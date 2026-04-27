
-- Enum for payment methods
CREATE TYPE public.proof_payment_method AS ENUM (
  'instapay',
  'vodafone_cash',
  'bank_transfer',
  'wise',
  'paypal',
  'payoneer',
  'fawry',
  'other'
);

-- Enum for review status
CREATE TYPE public.proof_review_status AS ENUM (
  'pending',
  'approved',
  'rejected'
);

-- Enum for proof type (deposit vs final)
CREATE TYPE public.proof_type AS ENUM (
  'deposit',
  'final',
  'other'
);

-- Main table
CREATE TABLE public.payment_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  client_user_id UUID,
  client_email TEXT NOT NULL,
  client_name TEXT,
  proof_type public.proof_type NOT NULL DEFAULT 'deposit',
  payment_method public.proof_payment_method NOT NULL,
  payment_method_other TEXT,
  amount_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EGP',
  reference_number TEXT,
  paid_at TIMESTAMPTZ,
  screenshot_url TEXT NOT NULL,
  notes TEXT,
  status public.proof_review_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_payment_proofs_project ON public.payment_proofs(project_id);
CREATE INDEX idx_payment_proofs_client ON public.payment_proofs(client_user_id);
CREATE INDEX idx_payment_proofs_status ON public.payment_proofs(status);

ALTER TABLE public.payment_proofs ENABLE ROW LEVEL SECURITY;

-- Admins: full access
CREATE POLICY "Admins manage payment proofs"
ON public.payment_proofs FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Clients: view their own proofs
CREATE POLICY "Clients view their own proofs"
ON public.payment_proofs FOR SELECT
TO authenticated
USING (
  client_user_id = auth.uid()
  OR client_email = (auth.jwt() ->> 'email')
);

-- Clients: insert proofs for their own projects (or own email)
CREATE POLICY "Clients submit proofs for their projects"
ON public.payment_proofs FOR INSERT
TO authenticated
WITH CHECK (
  client_user_id = auth.uid()
  AND (
    project_id IS NULL
    OR project_id IN (
      SELECT id FROM public.projects
      WHERE client_user_id = auth.uid()
         OR client_email = (auth.jwt() ->> 'email')
    )
  )
);

-- Clients: update only pending proofs they own (e.g., re-upload)
CREATE POLICY "Clients update their own pending proofs"
ON public.payment_proofs FOR UPDATE
TO authenticated
USING (client_user_id = auth.uid() AND status = 'pending')
WITH CHECK (client_user_id = auth.uid() AND status = 'pending');

-- Trigger: updated_at
CREATE TRIGGER trg_payment_proofs_updated_at
BEFORE UPDATE ON public.payment_proofs
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Trigger: when approved, mark project deposit_paid / final_paid + notify
CREATE OR REPLACE FUNCTION public.handle_payment_proof_approval()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status <> 'approved') THEN
    IF NEW.project_id IS NOT NULL THEN
      IF NEW.proof_type = 'deposit' THEN
        UPDATE public.projects
        SET deposit_paid = true,
            deposit_amount_cents = GREATEST(deposit_amount_cents, NEW.amount_cents),
            status = CASE WHEN status = 'awaiting_deposit' THEN 'pending_assignment'::project_status ELSE status END
        WHERE id = NEW.project_id;
      ELSIF NEW.proof_type = 'final' THEN
        UPDATE public.projects
        SET final_paid = true,
            status = 'delivered',
            delivered_at = COALESCE(delivered_at, now())
        WHERE id = NEW.project_id;
      END IF;
    END IF;

    INSERT INTO public.notifications (type, title, body, link)
    VALUES (
      'system',
      'Payment proof approved',
      coalesce(NEW.client_name, NEW.client_email) || ' • ' || (NEW.amount_cents/100.0)::text || ' ' || NEW.currency,
      CASE WHEN NEW.project_id IS NOT NULL
           THEN '/admin/projects/' || NEW.project_id::text
           ELSE '/admin/payment-proofs' END
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_payment_proofs_approval
AFTER UPDATE ON public.payment_proofs
FOR EACH ROW EXECUTE FUNCTION public.handle_payment_proof_approval();

-- Trigger: notify admin on new proof
CREATE OR REPLACE FUNCTION public.notify_new_payment_proof()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (type, title, body, link)
  VALUES (
    'new_payment',
    'New payment proof submitted',
    coalesce(NEW.client_name, NEW.client_email) || ' • ' || (NEW.amount_cents/100.0)::text || ' ' || NEW.currency || ' (' || NEW.payment_method::text || ')',
    '/admin/payment-proofs'
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_payment_proofs_notify_new
AFTER INSERT ON public.payment_proofs
FOR EACH ROW EXECUTE FUNCTION public.notify_new_payment_proof();

-- Storage bucket (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('payment-proofs', 'payment-proofs', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: clients upload to their own folder (auth.uid())
CREATE POLICY "Clients upload their payment proofs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'payment-proofs'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Clients view their own proof files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'payment-proofs'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Admins view all proof files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'payment-proofs'
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins manage all proof files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'payment-proofs'
  AND public.has_role(auth.uid(), 'admin')
);
