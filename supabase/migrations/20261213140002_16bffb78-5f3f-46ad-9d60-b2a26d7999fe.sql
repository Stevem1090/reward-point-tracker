GRANT UPDATE (deleted_at) ON public.family_captured_events TO authenticated;
CREATE POLICY "Family members dismiss captured events" ON public.family_captured_events FOR UPDATE TO authenticated USING (family_id = public.current_family_id()) WITH CHECK (family_id = public.current_family_id());
CREATE OR REPLACE FUNCTION public.delete_captured_event(_event uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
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
CREATE OR REPLACE FUNCTION public.convert_event_action_to_task(_action uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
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
CREATE INDEX captured_events_integration_idx ON public.family_captured_events (integration_id);
CREATE INDEX event_actions_family_idx ON public.family_event_actions (family_id);
CREATE INDEX event_actions_task_idx ON public.family_event_actions (task_id);