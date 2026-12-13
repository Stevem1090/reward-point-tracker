GRANT UPDATE (deleted_at) ON public.family_event_actions TO authenticated;
ALTER FUNCTION public.delete_event_action(uuid) SECURITY INVOKER;