CREATE OR REPLACE FUNCTION public.run_daily_school_digest()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE k text;
BEGIN
  IF to_char(now() AT TIME ZONE 'Europe/London', 'HH24:MI') <> '18:00' THEN RETURN; END IF;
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