
ALTER TABLE public.paddle_webhook_events
  ADD COLUMN IF NOT EXISTS retry_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS next_retry_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_retry_at timestamptz,
  ADD COLUMN IF NOT EXISTS retry_exhausted boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_paddle_webhook_events_retry
  ON public.paddle_webhook_events (next_retry_at)
  WHERE status = 'failed' AND retry_exhausted = false;

CREATE TABLE IF NOT EXISTS public.paddle_webhook_retry_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_row_id uuid NOT NULL REFERENCES public.paddle_webhook_events(id) ON DELETE CASCADE,
  attempt_number integer NOT NULL,
  status text NOT NULL,
  error_message text,
  duration_ms integer,
  triggered_by text NOT NULL DEFAULT 'cron',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_webhook_retry_attempts_event
  ON public.paddle_webhook_retry_attempts(event_row_id, created_at DESC);

ALTER TABLE public.paddle_webhook_retry_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view retry attempts"
  ON public.paddle_webhook_retry_attempts FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Service role manages retry attempts"
  ON public.paddle_webhook_retry_attempts
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
