CREATE TABLE public.meal_household_settings (
 family_id uuid PRIMARY KEY DEFAULT public.current_family_id() REFERENCES public.families(id) ON DELETE CASCADE,
 summary text NOT NULL DEFAULT '' CHECK (char_length(summary) <= 6000),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meal_household_settings TO authenticated;
GRANT ALL ON public.meal_household_settings TO service_role;
ALTER TABLE public.meal_household_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family members manage" ON public.meal_household_settings FOR ALL TO authenticated USING (family_id = public.current_family_id()) WITH CHECK (family_id = public.current_family_id());
CREATE TRIGGER meal_household_settings_updated_at BEFORE UPDATE ON public.meal_household_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
ALTER TABLE public.household_members ADD COLUMN spice_preference text CHECK (spice_preference IN ('none','mild','medium','hot'));