CREATE TABLE public.family_school_settings (
  family_id uuid PRIMARY KEY DEFAULT public.current_family_id() REFERENCES public.families(id) ON DELETE CASCADE,
  ai_context_notes text NOT NULL DEFAULT 'Capture only clear, relevant school events and required actions for our child in Year 3. Ignore other year groups and general school noise.',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.family_school_settings TO authenticated;
GRANT ALL ON public.family_school_settings TO service_role;

ALTER TABLE public.family_school_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Family members read school settings" ON public.family_school_settings
FOR SELECT TO authenticated USING (family_id = public.current_family_id());

CREATE POLICY "Family masters create school settings" ON public.family_school_settings
FOR INSERT TO authenticated WITH CHECK (family_id = public.current_family_id() AND public.is_family_master(family_id));

CREATE POLICY "Family masters update school settings" ON public.family_school_settings
FOR UPDATE TO authenticated USING (family_id = public.current_family_id() AND public.is_family_master(family_id))
WITH CHECK (family_id = public.current_family_id() AND public.is_family_master(family_id));

CREATE TRIGGER update_family_school_settings_updated_at BEFORE UPDATE ON public.family_school_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.family_school_settings (family_id, ai_context_notes)
SELECT f.id, COALESCE((
  SELECT fi.ai_context_notes
  FROM public.family_integrations fi
  WHERE fi.family_id = f.id AND fi.provider IN ('outlook', 'gmail')
  ORDER BY fi.enabled DESC, fi.updated_at DESC
  LIMIT 1
), 'Capture only clear, relevant school events and required actions for our child in Year 3. Ignore other year groups and general school noise.')
FROM public.families f
ON CONFLICT (family_id) DO NOTHING;