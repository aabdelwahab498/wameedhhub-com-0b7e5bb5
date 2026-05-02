
-- 2) Link column on payment_proofs
ALTER TABLE public.payment_proofs
  ADD COLUMN IF NOT EXISTS course_enrollment_id uuid REFERENCES public.course_enrollments(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS payment_proofs_course_enrollment_id_idx
  ON public.payment_proofs (course_enrollment_id);

-- 3) Allow guests + signed-in students to create enrollments in a published course
DROP POLICY IF EXISTS "Anyone can enroll in a course" ON public.course_enrollments;
CREATE POLICY "Anyone can enroll in a course"
ON public.course_enrollments
FOR INSERT
TO anon, authenticated
WITH CHECK (
  course_id IS NOT NULL
  AND char_length(trim(student_name)) BETWEEN 1 AND 200
  AND char_length(student_email) BETWEEN 3 AND 320
  AND student_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
  AND status = 'pending_payment'
  AND (auth.uid() IS NULL OR student_user_id IS NULL OR student_user_id = auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = course_id AND c.status = 'published'
  )
);

-- 4) Allow guests + students to submit a payment proof for a course enrollment
DROP POLICY IF EXISTS "Anyone can submit proof for course enrollment" ON public.payment_proofs;
CREATE POLICY "Anyone can submit proof for course enrollment"
ON public.payment_proofs
FOR INSERT
TO anon, authenticated
WITH CHECK (
  proof_type = 'course_enrollment'
  AND course_enrollment_id IS NOT NULL
  AND project_id IS NULL
  AND char_length(client_email) BETWEEN 3 AND 320
  AND client_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
  AND status = 'pending'
  AND (auth.uid() IS NULL OR client_user_id IS NULL OR client_user_id = auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.course_enrollments ce
    WHERE ce.id = course_enrollment_id
      AND (
        (ce.student_user_id IS NOT NULL AND ce.student_user_id = auth.uid())
        OR ce.student_email = client_email
      )
  )
);

-- 5) Students view own course payment proofs (by id or email)
DROP POLICY IF EXISTS "Students view own course proofs" ON public.payment_proofs;
CREATE POLICY "Students view own course proofs"
ON public.payment_proofs
FOR SELECT
TO authenticated
USING (
  proof_type = 'course_enrollment'
  AND course_enrollment_id IS NOT NULL
  AND (
    client_user_id = auth.uid()
    OR client_email = (auth.jwt() ->> 'email')
  )
);

-- 6) Trigger: when admin approves proof -> activate enrollment; when rejected -> revert
CREATE OR REPLACE FUNCTION public.sync_course_enrollment_from_proof()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.proof_type <> 'course_enrollment' OR NEW.course_enrollment_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'approved' THEN
      UPDATE public.course_enrollments
      SET status = 'active',
          activated_at = COALESCE(activated_at, now()),
          amount_paid_cents = NEW.amount_cents,
          currency = NEW.currency,
          payment_method = NEW.payment_method::text,
          payment_reference = NEW.reference_number,
          payment_proof_url = NEW.screenshot_url,
          updated_at = now()
      WHERE id = NEW.course_enrollment_id;

      UPDATE public.courses
      SET enrollment_count = enrollment_count + 1,
          updated_at = now()
      WHERE id = (SELECT course_id FROM public.course_enrollments WHERE id = NEW.course_enrollment_id);

    ELSIF NEW.status = 'rejected' THEN
      UPDATE public.course_enrollments
      SET status = 'pending_payment',
          updated_at = now()
      WHERE id = NEW.course_enrollment_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.sync_course_enrollment_from_proof() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_sync_course_enrollment_from_proof ON public.payment_proofs;
CREATE TRIGGER trg_sync_course_enrollment_from_proof
AFTER UPDATE ON public.payment_proofs
FOR EACH ROW
EXECUTE FUNCTION public.sync_course_enrollment_from_proof();

-- 7) Allow students/guests to look up an enrollment by its (random) id — needed for the success screen
DROP POLICY IF EXISTS "Public can read enrollment by id" ON public.course_enrollments;
CREATE POLICY "Public can read enrollment by id"
ON public.course_enrollments
FOR SELECT
TO anon, authenticated
USING (true);
