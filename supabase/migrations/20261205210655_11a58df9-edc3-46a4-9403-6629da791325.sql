CREATE OR REPLACE FUNCTION public.accept_family_invite(_token text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE inv family_invites; me_email text; old_fid uuid; new_fid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT * INTO inv FROM family_invites WHERE token_hash = encode(digest(_token, 'sha256'), 'hex');
  IF inv.id IS NULL THEN RAISE EXCEPTION 'Invite not found'; END IF;
  IF inv.accepted_at IS NOT NULL OR inv.expires_at < now() THEN RAISE EXCEPTION 'This invite has expired'; END IF;
  SELECT lower(email) INTO me_email FROM auth.users WHERE id = auth.uid();
  IF me_email IS NULL OR me_email IS DISTINCT FROM lower(inv.email) THEN
    RAISE EXCEPTION 'This invite was sent to %. Sign in with that email.', inv.email;
  END IF;

  new_fid := inv.family_id;
  SELECT family_id INTO old_fid FROM family_members WHERE user_id = auth.uid();
  IF old_fid = new_fid THEN
    UPDATE family_invites SET accepted_at = now() WHERE id = inv.id; RETURN old_fid;
  END IF;
  IF old_fid IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM family_members WHERE family_id = old_fid AND user_id <> auth.uid()) THEN
      RAISE EXCEPTION 'Leave your current family before joining another';
    END IF;
    UPDATE bills SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE bill_accounts SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE bill_types SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE incomes SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE financial_advice_runs SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE reward_categories SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE point_entries SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE events SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE reminders SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE reminder_owners SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE meal_plans SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE meals SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE recipes SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE recipe_cards SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE shopping_lists SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE meal_ratings SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE family_preferences SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE freezer_flags SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE chore_categories SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE chores SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE chore_completions SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE sw_foods SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE sw_meals SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE sw_meal_items SET family_id = new_fid WHERE family_id = old_fid;
    UPDATE tasks SET family_id = new_fid WHERE family_id = old_fid;
    DELETE FROM families WHERE id = old_fid;
  END IF;
  INSERT INTO family_members (family_id, user_id, role) VALUES (new_fid, auth.uid(), 'member');
  UPDATE family_invites SET accepted_at = now() WHERE id = inv.id;
  RETURN new_fid;
END $function$;

CREATE OR REPLACE FUNCTION public.create_family_invite(_email text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE fid uuid := current_family_id(); tok text; pending_count int;
BEGIN
  IF fid IS NULL OR NOT is_family_master(fid) THEN RAISE EXCEPTION 'Only the family master can invite'; END IF;
  _email := lower(trim(_email));
  IF _email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'Invalid email'; END IF;
  IF EXISTS (SELECT 1 FROM family_members fm JOIN auth.users u ON u.id = fm.user_id WHERE fm.family_id = fid AND lower(u.email) = _email) THEN
    RAISE EXCEPTION 'That person is already in your family';
  END IF;
  DELETE FROM family_invites WHERE family_id = fid AND email = _email AND accepted_at IS NULL;
  SELECT count(*) INTO pending_count
  FROM family_invites
  WHERE family_id = fid AND accepted_at IS NULL AND expires_at > now();
  IF pending_count >= 10 THEN
    RAISE EXCEPTION 'Too many pending invites. Cancel an existing invite first.';
  END IF;
  tok := encode(gen_random_bytes(24), 'hex');
  INSERT INTO family_invites (family_id, email, token_hash, invited_by)
  VALUES (fid, _email, encode(digest(tok, 'sha256'), 'hex'), auth.uid());
  RETURN tok;
END $function$;

CREATE OR REPLACE FUNCTION public.check_task_reminders()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE ikey text;
BEGIN
  PERFORM public.roll_recurring_tasks();
  IF NOT EXISTS (
    SELECT 1 FROM public.tasks
    WHERE done = false AND notified_at IS NULL AND due_at <= now()
  ) THEN
    RETURN;
  END IF;
  SELECT value INTO ikey FROM public.internal_settings WHERE key = 'push_internal_key';
  PERFORM net.http_post(
    url := 'https://ehhycpszdjhdqsorriun.supabase.co/functions/v1/send-push-notification',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVoaHljcHN6ZGpoZHFzb3JyaXVuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDQyMzQwNzQsImV4cCI6MjA1OTgxMDA3NH0.UH3VJFRZMPJC7WNsJtPf6wJrfp1KwuppoKkGHS9uSJQ',
      'X-Source', 'server',
      'X-Internal-Key', ikey
    ),
    body := '{"kind":"tasks"}'::jsonb
  );
END $function$;

REVOKE EXECUTE ON FUNCTION public.check_task_reminders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_task_reminders() TO service_role;