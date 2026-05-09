
-- Webhook events log
CREATE TABLE IF NOT EXISTS public.paddle_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text,
  event_type text NOT NULL,
  environment text NOT NULL DEFAULT 'sandbox',
  status text NOT NULL DEFAULT 'received',
  error_message text,
  payload jsonb,
  occurred_at timestamptz,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_paddle_webhook_events_created_at ON public.paddle_webhook_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_paddle_webhook_events_event_type ON public.paddle_webhook_events (event_type);
CREATE INDEX IF NOT EXISTS idx_paddle_webhook_events_status ON public.paddle_webhook_events (status);

ALTER TABLE public.paddle_webhook_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view paddle webhook events"
ON public.paddle_webhook_events FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Service role can manage paddle webhook events"
ON public.paddle_webhook_events FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

-- Email template fields for renewal reminders
ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS renewal_reminder_email_subject text,
  ADD COLUMN IF NOT EXISTS renewal_reminder_email_body text;
