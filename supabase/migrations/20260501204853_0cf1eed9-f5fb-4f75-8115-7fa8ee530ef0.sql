ALTER TABLE public.support_handoff_requests
ADD COLUMN IF NOT EXISTS messenger text,
ADD COLUMN IF NOT EXISTS preferred_channel text;