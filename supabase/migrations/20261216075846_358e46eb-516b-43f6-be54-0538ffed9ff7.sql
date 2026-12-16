ALTER TABLE public.daily_email_digests ADD COLUMN IF NOT EXISTS sections jsonb;
ALTER TABLE public.push_tokens ADD COLUMN IF NOT EXISTS channels text[];