-- Helper: detect if user is team member (any team)
CREATE OR REPLACE FUNCTION public.is_any_team_member(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.team_members WHERE user_id = _user_id)
$$;

-- Categories enum
DO $$ BEGIN
  CREATE TYPE public.learning_category AS ENUM ('design','development','marketing','business','soft_skills','other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Resource type enum
DO $$ BEGIN
  CREATE TYPE public.learning_resource_type AS ENUM ('course','video','article','book','podcast','other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE public.learning_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  author_name text,
  title text NOT NULL,
  description text,
  url text,
  cover_image_url text,
  category public.learning_category NOT NULL DEFAULT 'other',
  resource_type public.learning_resource_type NOT NULL DEFAULT 'other',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.learning_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage all recommendations"
  ON public.learning_recommendations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "Team & admin view recommendations"
  ON public.learning_recommendations FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR public.is_any_team_member(auth.uid()));

CREATE POLICY "Team members add own recommendations"
  ON public.learning_recommendations FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND (public.has_role(auth.uid(),'admin') OR public.is_any_team_member(auth.uid())));

CREATE POLICY "Authors update own recommendations"
  ON public.learning_recommendations FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Authors delete own recommendations"
  ON public.learning_recommendations FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE TRIGGER update_learning_recommendations_updated_at
  BEFORE UPDATE ON public.learning_recommendations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE INDEX idx_learning_recommendations_created_at ON public.learning_recommendations(created_at DESC);
CREATE INDEX idx_learning_recommendations_category ON public.learning_recommendations(category);

-- Public storage bucket for cover images
INSERT INTO storage.buckets (id, name, public)
VALUES ('learning-covers','learning-covers', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read learning covers"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'learning-covers');

CREATE POLICY "Authenticated upload learning covers"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'learning-covers' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Owners update own learning covers"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'learning-covers' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Owners delete own learning covers"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'learning-covers' AND auth.uid()::text = (storage.foldername(name))[1]);
