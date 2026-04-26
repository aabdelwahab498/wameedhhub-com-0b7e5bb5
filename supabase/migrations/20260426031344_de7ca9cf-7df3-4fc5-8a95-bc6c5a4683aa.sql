
-- Service categories
CREATE TABLE public.service_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  color TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage categories" ON public.service_categories FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Anyone can view categories" ON public.service_categories FOR SELECT TO anon, authenticated USING (true);

-- Services
CREATE TABLE public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'usd',
  category_id UUID REFERENCES public.service_categories(id) ON DELETE SET NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage services" ON public.services FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Anyone can view active services" ON public.services FOR SELECT TO anon, authenticated USING (active = true);
CREATE TRIGGER trg_services_updated BEFORE UPDATE ON public.services
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Funnels
CREATE TYPE public.funnel_status AS ENUM ('draft', 'active', 'archived');

CREATE TABLE public.funnels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  status public.funnel_status NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.funnels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage funnels" ON public.funnels FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE TRIGGER trg_funnels_updated BEFORE UPDATE ON public.funnels
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Funnel steps
CREATE TYPE public.funnel_step_type AS ENUM ('landing', 'offer', 'checkout', 'thank_you');

CREATE TABLE public.funnel_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  funnel_id UUID NOT NULL REFERENCES public.funnels(id) ON DELETE CASCADE,
  step_type public.funnel_step_type NOT NULL,
  title TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.funnel_steps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage funnel steps" ON public.funnel_steps FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE INDEX idx_funnel_steps_funnel ON public.funnel_steps(funnel_id, position);

-- Funnel <-> Services
CREATE TABLE public.funnel_services (
  funnel_id UUID NOT NULL REFERENCES public.funnels(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  PRIMARY KEY (funnel_id, service_id)
);
ALTER TABLE public.funnel_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage funnel-services" ON public.funnel_services FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));

-- Notifications
CREATE TYPE public.notification_type AS ENUM ('new_lead', 'new_payment', 'system');

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type public.notification_type NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  link TEXT,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view notifications" ON public.notifications FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update notifications" ON public.notifications FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete notifications" ON public.notifications FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'));

-- App settings (singleton row pattern)
CREATE TABLE public.app_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  whatsapp_number TEXT,
  contact_email TEXT,
  webhook_url TEXT,
  stripe_publishable_key TEXT,
  notify_on_new_lead BOOLEAN NOT NULL DEFAULT true,
  notify_on_new_payment BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage settings" ON public.app_settings FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE TRIGGER trg_app_settings_updated BEFORE UPDATE ON public.app_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Triggers to auto-create notifications
CREATE OR REPLACE FUNCTION public.notify_new_lead()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (type, title, body, link)
  VALUES ('new_lead', 'New lead: ' || NEW.name, NEW.email, '/admin/leads/' || NEW.id::text);
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_notify_new_lead AFTER INSERT ON public.leads
FOR EACH ROW EXECUTE FUNCTION public.notify_new_lead();

CREATE OR REPLACE FUNCTION public.notify_new_payment()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.status = 'succeeded') OR
     (TG_OP = 'UPDATE' AND NEW.status = 'succeeded' AND OLD.status <> 'succeeded') THEN
    INSERT INTO public.notifications (type, title, body, link)
    VALUES ('new_payment',
            'Payment received: $' || (NEW.amount/100.0)::text,
            NEW.customer_email || ' • ' || NEW.plan_name,
            '/admin/payments');
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_notify_new_payment AFTER INSERT OR UPDATE ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.notify_new_payment();

-- Seed default categories + settings row
INSERT INTO public.service_categories (name, slug, color) VALUES
  ('Web Development', 'web-development', '#7c3aed'),
  ('Marketing', 'marketing', '#f59e0b'),
  ('Systems', 'systems', '#0ea5e9');

INSERT INTO public.app_settings (whatsapp_number, contact_email, notify_on_new_lead, notify_on_new_payment)
VALUES (NULL, NULL, true, true);
