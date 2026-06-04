-- 1) Course reviews: column-level REVOKE on sensitive columns
REVOKE SELECT (student_email, student_user_id) ON public.course_reviews FROM anon, authenticated;

-- 2) Payment proofs: require authentication to submit course-enrollment proofs
DROP POLICY IF EXISTS "Anyone can submit proof for course enrollment" ON public.payment_proofs;

CREATE POLICY "Authenticated users submit proof for course enrollment"
ON public.payment_proofs
FOR INSERT
TO authenticated
WITH CHECK (
  proof_type = 'course_enrollment'::proof_type
  AND course_enrollment_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.course_enrollments e
    WHERE e.id = payment_proofs.course_enrollment_id
      AND (
        e.student_user_id = auth.uid()
        OR e.student_email = (auth.jwt() ->> 'email')
      )
  )
);

-- 3) Tracking integrations: hide the base table from non-admins, expose a safe view
DROP POLICY IF EXISTS "Public can view enabled tracking integrations" ON public.tracking_integrations;

CREATE OR REPLACE VIEW public.tracking_integrations_public
WITH (security_invoker = true) AS
SELECT id, type, name, config, placement, position
FROM public.tracking_integrations
WHERE is_enabled = true;

GRANT SELECT ON public.tracking_integrations_public TO anon, authenticated;

-- Allow the view (which runs as the caller thanks to security_invoker) to read
-- enabled rows. Admins still manage the base table via the existing admin policy.
CREATE POLICY "Public reads enabled rows via view"
ON public.tracking_integrations
FOR SELECT
TO anon, authenticated
USING (is_enabled = true);

-- Re-revoke direct access to the internal-only "notes" column from public roles
REVOKE SELECT (notes) ON public.tracking_integrations FROM anon, authenticated;