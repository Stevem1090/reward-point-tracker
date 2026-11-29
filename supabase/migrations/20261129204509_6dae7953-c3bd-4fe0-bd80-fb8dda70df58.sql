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
  IF me_email <> inv.email THEN RAISE EXCEPTION 'This invite was sent to %. Sign in with that email.', inv.email; END IF;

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
REVOKE EXECUTE ON FUNCTION public.accept_family_invite(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_family_invite(text) TO authenticated;