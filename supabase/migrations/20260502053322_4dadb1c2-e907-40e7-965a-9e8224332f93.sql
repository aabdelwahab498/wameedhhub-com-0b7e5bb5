-- Portfolio projects table
CREATE TABLE public.portfolio_projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL,
  title_ar TEXT,
  short_description_en TEXT NOT NULL DEFAULT '',
  short_description_ar TEXT,
  overview_en TEXT NOT NULL DEFAULT '',
  overview_ar TEXT,
  problem_en TEXT NOT NULL DEFAULT '',
  problem_ar TEXT,
  solution_en TEXT NOT NULL DEFAULT '',
  solution_ar TEXT,
  technologies TEXT[] NOT NULL DEFAULT '{}'::text[],
  image_url TEXT,
  live_url TEXT NOT NULL DEFAULT '',
  is_client_live BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.portfolio_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active portfolio projects"
  ON public.portfolio_projects FOR SELECT
  USING (active = true);

CREATE POLICY "Admins manage portfolio projects"
  ON public.portfolio_projects FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_portfolio_projects_updated_at
  BEFORE UPDATE ON public.portfolio_projects
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_portfolio_projects_position ON public.portfolio_projects(position);
CREATE INDEX idx_portfolio_projects_active ON public.portfolio_projects(active);

-- Storage bucket for portfolio images (public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('portfolio-images', 'portfolio-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Public can view portfolio images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'portfolio-images');

CREATE POLICY "Admins upload portfolio images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'portfolio-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins update portfolio images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'portfolio-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins delete portfolio images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'portfolio-images' AND has_role(auth.uid(), 'admin'::app_role));