ALTER TABLE public.bill_accounts ADD COLUMN show_on_dashboard boolean NOT NULL DEFAULT false;

UPDATE public.bill_accounts a SET show_on_dashboard = true
WHERE a.id IN (
  SELECT DISTINCT ON (family_id) id FROM public.bill_accounts
  WHERE lower(trim(name)) = 'bills account'
  ORDER BY family_id, created_at
);

CREATE UNIQUE INDEX bill_accounts_one_dashboard_per_family
  ON public.bill_accounts (family_id) WHERE show_on_dashboard;

-- Choosing one account switches off the family's previous choice in the same write.
CREATE OR REPLACE FUNCTION public.keep_one_dashboard_account()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  UPDATE public.bill_accounts SET show_on_dashboard = false
  WHERE family_id = NEW.family_id AND id <> NEW.id AND show_on_dashboard;
  RETURN NEW;
END;
$$;

CREATE TRIGGER keep_one_dashboard_account
BEFORE INSERT OR UPDATE OF show_on_dashboard ON public.bill_accounts
FOR EACH ROW WHEN (NEW.show_on_dashboard) EXECUTE FUNCTION public.keep_one_dashboard_account();