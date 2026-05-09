
CREATE TABLE IF NOT EXISTS public.renewal_reminder_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.subscription_orders(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('email','whatsapp')),
  status text NOT NULL CHECK (status IN ('sent','failed','skipped')),
  trigger_type text NOT NULL DEFAULT 'auto' CHECK (trigger_type IN ('auto','manual','retry')),
  days_before integer,
  recipient text,
  error_message text,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reminder_logs_order ON public.renewal_reminder_logs(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reminder_logs_created ON public.renewal_reminder_logs(created_at DESC);

ALTER TABLE public.renewal_reminder_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view reminder logs"
  ON public.renewal_reminder_logs FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Service role manages reminder logs"
  ON public.renewal_reminder_logs
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
