-- 1) Add assignment columns
ALTER TABLE public.support_handoff_requests
  ADD COLUMN IF NOT EXISTS assigned_to uuid,
  ADD COLUMN IF NOT EXISTS assigned_by uuid,
  ADD COLUMN IF NOT EXISTS assigned_at timestamptz,
  ADD COLUMN IF NOT EXISTS assigned_channel text,
  ADD COLUMN IF NOT EXISTS assignment_note text;

-- Optional check on channel value
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'support_handoff_assigned_channel_check'
  ) THEN
    ALTER TABLE public.support_handoff_requests
      ADD CONSTRAINT support_handoff_assigned_channel_check
      CHECK (assigned_channel IS NULL OR assigned_channel IN ('whatsapp','phone','email','messenger'));
  END IF;
END$$;

-- Index for fast lookups by assignee
CREATE INDEX IF NOT EXISTS idx_support_handoff_assigned_to
  ON public.support_handoff_requests(assigned_to);

-- 2) RLS: assigned team member can view & update their assigned requests
DROP POLICY IF EXISTS "Assigned member can view their requests" ON public.support_handoff_requests;
CREATE POLICY "Assigned member can view their requests"
ON public.support_handoff_requests
FOR SELECT
TO authenticated
USING (assigned_to = auth.uid());

DROP POLICY IF EXISTS "Assigned member can update their requests" ON public.support_handoff_requests;
CREATE POLICY "Assigned member can update their requests"
ON public.support_handoff_requests
FOR UPDATE
TO authenticated
USING (assigned_to = auth.uid())
WITH CHECK (assigned_to = auth.uid());