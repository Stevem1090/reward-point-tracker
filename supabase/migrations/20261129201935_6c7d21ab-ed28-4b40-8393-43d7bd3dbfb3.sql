CREATE TABLE public.household_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL DEFAULT public.current_family_id() REFERENCES public.families(id) ON DELETE CASCADE,
  name text NOT NULL,
  age integer,
  relationship text,
  loves text,
  dislikes text,
  allergies text,
  cooking_notes text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.household_members TO authenticated;
GRANT ALL ON public.household_members TO service_role;
ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family members manage" ON public.household_members FOR ALL TO authenticated
  USING (family_id = public.current_family_id()) WITH CHECK (family_id = public.current_family_id());
CREATE TRIGGER household_members_updated_at BEFORE UPDATE ON public.household_members
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.meal_day_guidelines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL DEFAULT public.current_family_id() REFERENCES public.families(id) ON DELETE CASCADE,
  day_of_week text NOT NULL,
  guideline text NOT NULL DEFAULT '',
  default_member_ids uuid[] NOT NULL DEFAULT '{}',
  skip boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (family_id, day_of_week)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meal_day_guidelines TO authenticated;
GRANT ALL ON public.meal_day_guidelines TO service_role;
ALTER TABLE public.meal_day_guidelines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family members manage" ON public.meal_day_guidelines FOR ALL TO authenticated
  USING (family_id = public.current_family_id()) WITH CHECK (family_id = public.current_family_id());
CREATE TRIGGER meal_day_guidelines_updated_at BEFORE UPDATE ON public.meal_day_guidelines
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.meal_plans ADD COLUMN day_plan jsonb;