CREATE TABLE public.family_integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL DEFAULT public.current_family_id() REFERENCES public.families(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('outlook', 'gmail', 'google_calendar')),
  enabled boolean NOT NULL DEFAULT true,
  scan_emails boolean NOT NULL DEFAULT false,
  scan_calendar boolean NOT NULL DEFAULT false,
  monitored_senders text[] NOT NULL DEFAULT '{}',
  ai_context_notes text NOT NULL DEFAULT 'Capture only clear, relevant school events and required actions for our child in Year 3. Ignore other year groups and general school noise.',
  last_scanned_at timestamp with time zone,
  last_error text,
  lease_expires_at timestamp with time zone,
  paused_reason text,
  rate_limit_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (family_id, provider)
);
GRANT SELECT ON public.family_integrations TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.family_integrations TO authenticated;
GRANT ALL ON public.family_integrations TO service_role;
ALTER TABLE public.family_integrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family members view integrations" ON public.family_integrations FOR SELECT TO authenticated USING (family_id = public.current_family_id());
CREATE POLICY "Family masters add integrations" ON public.family_integrations FOR INSERT TO authenticated WITH CHECK (family_id = public.current_family_id() AND public.is_family_master(family_id));
CREATE POLICY "Family masters edit integrations" ON public.family_integrations FOR UPDATE TO authenticated USING (family_id = public.current_family_id() AND public.is_family_master(family_id)) WITH CHECK (family_id = public.current_family_id() AND public.is_family_master(family_id));
CREATE POLICY "Family masters remove integrations" ON public.family_integrations FOR DELETE TO authenticated USING (family_id = public.current_family_id() AND public.is_family_master(family_id));

CREATE TABLE public.family_captured_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  integration_id uuid REFERENCES public.family_integrations(id) ON DELETE SET NULL,
  source text NOT NULL CHECK (source IN ('outlook_email', 'gmail_email', 'outlook_calendar', 'google_calendar', 'manual')),
  source_external_id text,
  source_web_link text,
  fingerprint text NOT NULL,
  title text NOT NULL,
  description text,
  event_date date NOT NULL,
  end_date date,
  start_at timestamp with time zone,
  end_at timestamp with time zone,
  category text,
  deleted_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (family_id, fingerprint)
);
GRANT SELECT ON public.family_captured_events TO authenticated;
GRANT ALL ON public.family_captured_events TO service_role;
ALTER TABLE public.family_captured_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family members view captured events" ON public.family_captured_events FOR SELECT TO authenticated USING (family_id = public.current_family_id());
CREATE INDEX captured_events_family_date_idx ON public.family_captured_events (family_id, event_date) WHERE deleted_at IS NULL;

CREATE TABLE public.family_event_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.family_captured_events(id) ON DELETE CASCADE,
  description text NOT NULL,
  due_date date,
  task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);
GRANT SELECT ON public.family_event_actions TO authenticated;
GRANT UPDATE (task_id) ON public.family_event_actions TO authenticated;
GRANT ALL ON public.family_event_actions TO service_role;
ALTER TABLE public.family_event_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family members view event actions" ON public.family_event_actions FOR SELECT TO authenticated USING (family_id = public.current_family_id());
CREATE POLICY "Family members link event actions" ON public.family_event_actions FOR UPDATE TO authenticated USING (family_id = public.current_family_id()) WITH CHECK (family_id = public.current_family_id());
CREATE UNIQUE INDEX event_actions_unique_description_idx ON public.family_event_actions (event_id, lower(description));

CREATE TABLE public.family_email_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  integration_id uuid NOT NULL REFERENCES public.family_integrations(id) ON DELETE CASCADE,
  provider_message_id text NOT NULL,
  subject text NOT NULL,
  sender text NOT NULL,
  received_at timestamp with time zone NOT NULL,
  web_link text,
  summary text NOT NULL DEFAULT '',
  relevant boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (integration_id, provider_message_id)
);
GRANT SELECT ON public.family_email_messages TO authenticated;
GRANT ALL ON public.family_email_messages TO service_role;
ALTER TABLE public.family_email_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family members view processed emails" ON public.family_email_messages FOR SELECT TO authenticated USING (family_id = public.current_family_id());
CREATE INDEX email_messages_family_received_idx ON public.family_email_messages (family_id, received_at);

CREATE TABLE public.daily_email_digests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  digest_date date NOT NULL,
  summary_text text NOT NULL,
  action_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  source_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (family_id, digest_date)
);
GRANT SELECT ON public.daily_email_digests TO authenticated;
GRANT ALL ON public.daily_email_digests TO service_role;
ALTER TABLE public.daily_email_digests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family members view daily digests" ON public.daily_email_digests FOR SELECT TO authenticated USING (family_id = public.current_family_id());

ALTER TABLE public.user_profiles ADD COLUMN school_digest_notifications boolean NOT NULL DEFAULT true;

CREATE TRIGGER update_family_integrations_updated_at BEFORE UPDATE ON public.family_integrations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_family_captured_events_updated_at BEFORE UPDATE ON public.family_captured_events FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_family_event_actions_updated_at BEFORE UPDATE ON public.family_event_actions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_daily_email_digests_updated_at BEFORE UPDATE ON public.daily_email_digests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.family_integrations (family_id, provider, enabled, scan_emails, scan_calendar, monitored_senders)
SELECT f.id, p.provider, true, p.provider IN ('outlook', 'gmail'), false,
  CASE WHEN p.provider IN ('outlook', 'gmail') THEN ARRAY['@schoolcomms.com'] ELSE ARRAY[]::text[] END
FROM public.families f
CROSS JOIN (VALUES ('outlook'), ('gmail'), ('google_calendar')) AS p(provider)
ON CONFLICT (family_id, provider) DO NOTHING;

CREATE OR REPLACE FUNCTION public.delete_captured_event(_event uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  UPDATE public.family_captured_events e
  SET deleted_at = now()
  WHERE e.id = _event
    AND e.family_id = public.current_family_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'Event not found'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.delete_captured_event(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_captured_event(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.convert_event_action_to_task(_action uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  a public.family_event_actions%ROWTYPE;
  e public.family_captured_events%ROWTYPE;
  s uuid;
  t uuid;
  due timestamp with time zone;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT * INTO a FROM public.family_event_actions WHERE id = _action AND family_id = public.current_family_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'Action not found'; END IF;
  IF a.task_id IS NOT NULL THEN RETURN a.task_id; END IF;
  SELECT * INTO e FROM public.family_captured_events WHERE id = a.event_id;
  SELECT id INTO s FROM public.task_sections WHERE family_id = a.family_id AND lower(name) = 'school' ORDER BY sort_order LIMIT 1;
  IF s IS NULL THEN
    INSERT INTO public.task_sections (family_id, name, sort_order, created_by)
    VALUES (a.family_id, 'School', COALESCE((SELECT max(sort_order) + 1 FROM public.task_sections WHERE family_id = a.family_id), 0), auth.uid())
    RETURNING id INTO s;
  END IF;
  due := ((COALESCE(a.due_date, e.event_date)::timestamp + time '09:00') AT TIME ZONE 'Europe/London');
  INSERT INTO public.tasks (family_id, section_id, title, notes, due_at, is_private, owner_id, sort_order)
  VALUES (a.family_id, s, a.description, 'From school event: ' || e.title || COALESCE(E'\n' || e.source_web_link, ''), due, false, auth.uid(), 0)
  RETURNING id INTO t;
  UPDATE public.family_event_actions SET task_id = t WHERE id = a.id;
  RETURN t;
END;
$$;
REVOKE ALL ON FUNCTION public.convert_event_action_to_task(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.convert_event_action_to_task(uuid) TO authenticated;

INSERT INTO public.internal_settings (key, value)
VALUES ('email_sync_internal_key', gen_random_uuid()::text)
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.run_connected_email_scan()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE k text;
BEGIN
  SELECT value INTO k FROM public.internal_settings WHERE key = 'email_sync_internal_key';
  PERFORM net.http_post(
    url := 'https://ehhycpszdjhdqsorriun.supabase.co/functions/v1/scan-connected-emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVoaHljcHN6ZGpoZHFzb3JyaXVuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDQyMzQwNzQsImV4cCI6MjA1OTgxMDA3NH0.UH3VJFRZMPJC7WNsJtPf6wJrfp1KwuppoKkGHS9uSJQ', 'X-Internal-Key', k),
    body := '{}'::jsonb
  );
END;
$$;
REVOKE ALL ON FUNCTION public.run_connected_email_scan() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.run_connected_email_scan() TO service_role;

CREATE OR REPLACE FUNCTION public.run_daily_school_digest()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE k text;
BEGIN
  SELECT value INTO k FROM public.internal_settings WHERE key = 'email_sync_internal_key';
  PERFORM net.http_post(
    url := 'https://ehhycpszdjhdqsorriun.supabase.co/functions/v1/send-daily-school-digest',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVoaHljcHN6ZGpoZHFzb3JyaXVuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDQyMzQwNzQsImV4cCI6MjA1OTgxMDA3NH0.UH3VJFRZMPJC7WNsJtPf6wJrfp1KwuppoKkGHS9uSJQ', 'X-Internal-Key', k),
    body := '{}'::jsonb
  );
END;
$$;
REVOKE ALL ON FUNCTION public.run_daily_school_digest() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.run_daily_school_digest() TO service_role;
