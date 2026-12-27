CREATE TABLE public.bill_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id uuid NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  pay_period text NOT NULL CHECK (pay_period ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  amount numeric NOT NULL CHECK (amount >= 0),
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bill_id, pay_period)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.bill_overrides TO authenticated;
GRANT ALL ON public.bill_overrides TO service_role;

ALTER TABLE public.bill_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Family members manage bill overrides" ON public.bill_overrides
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.bills b WHERE b.id = bill_id AND b.family_id = public.current_family_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.bills b WHERE b.id = bill_id AND b.family_id = public.current_family_id()));

CREATE TRIGGER update_bill_overrides_updated_at
  BEFORE UPDATE ON public.bill_overrides
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();