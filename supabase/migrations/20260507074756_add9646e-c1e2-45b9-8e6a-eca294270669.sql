
-- course_reviews: hide student_email from public/authenticated
REVOKE SELECT ON public.course_reviews FROM anon, authenticated;
GRANT SELECT (id, course_id, student_user_id, student_name, student_avatar_url,
              rating, comment, source, source_url, status, is_featured, created_at)
  ON public.course_reviews TO anon, authenticated;
GRANT SELECT ON public.course_reviews TO service_role;

-- handover_step_completions: tighten WITH CHECK
DROP POLICY IF EXISTS "Users manage own step completion" ON public.handover_step_completions;

CREATE POLICY "Users manage own step completion"
  ON public.handover_step_completions
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.handover_steps hs
      JOIN public.project_handovers ph ON ph.id = hs.handover_id
      JOIN public.projects p ON p.id = ph.project_id
      WHERE hs.id = handover_step_completions.step_id
        AND p.client_user_id = auth.uid()
    )
  );
