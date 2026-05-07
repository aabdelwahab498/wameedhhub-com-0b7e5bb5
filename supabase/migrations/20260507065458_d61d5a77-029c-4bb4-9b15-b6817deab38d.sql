
CREATE TABLE IF NOT EXISTS public.team_member_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_user_id uuid,
  target_email text,
  action text NOT NULL,
  performed_by uuid,
  performed_by_email text,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_team_audit_target ON public.team_member_audit_log(target_user_id);
CREATE INDEX IF NOT EXISTS idx_team_audit_created ON public.team_member_audit_log(created_at DESC);

ALTER TABLE public.team_member_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view team audit log"
  ON public.team_member_audit_log FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert team audit log"
  ON public.team_member_audit_log FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
