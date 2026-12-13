ALTER TABLE public.family_event_actions ADD COLUMN deleted_at timestamptz;
CREATE OR REPLACE FUNCTION public.delete_event_action(_action uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  UPDATE public.family_event_actions SET deleted_at = now()
  WHERE id = _action AND family_id = public.current_family_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'Action not found'; END IF;
END; $$;
REVOKE ALL ON FUNCTION public.delete_event_action(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_event_action(uuid) TO authenticated;