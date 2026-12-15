CREATE OR REPLACE FUNCTION public.protect_integration_scan_state()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' AND current_user NOT IN ('postgres','service_role') THEN
    NEW.rate_limit_count := OLD.rate_limit_count;
    NEW.lease_expires_at := OLD.lease_expires_at;
    NEW.last_scanned_at := OLD.last_scanned_at;
    IF NEW.paused_reason IS NOT NULL AND NEW.paused_reason IS DISTINCT FROM OLD.paused_reason THEN
      NEW.paused_reason := OLD.paused_reason;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_integration_scan_state ON public.family_integrations;
CREATE TRIGGER protect_integration_scan_state BEFORE UPDATE ON public.family_integrations
FOR EACH ROW EXECUTE FUNCTION public.protect_integration_scan_state();