CREATE OR REPLACE FUNCTION public.acquire_family_integration_lease(_integration uuid)
RETURNS public.family_integrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE acquired public.family_integrations%ROWTYPE;
BEGIN
  UPDATE public.family_integrations
  SET lease_expires_at = now() + interval '10 minutes'
  WHERE id = _integration
    AND enabled = true
    AND paused_reason IS NULL
    AND (lease_expires_at IS NULL OR lease_expires_at < now())
  RETURNING * INTO acquired;
  RETURN acquired;
END;
$$;
REVOKE ALL ON FUNCTION public.acquire_family_integration_lease(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_family_integration_lease(uuid) TO service_role;