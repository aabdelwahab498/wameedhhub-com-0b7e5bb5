
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS partnership_type course_partnership_type NOT NULL DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS instructor_id uuid,
  ADD COLUMN IF NOT EXISTS platform_share_percent numeric(5,2),
  ADD COLUMN IF NOT EXISTS platform_flat_fee_cents bigint NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.instructors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  avatar_url text,
  bio_en text,
  bio_ar text,
  default_platform_share_percent numeric(5,2) NOT NULL DEFAULT 50.00,
  default_platform_flat_fee_cents bigint NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  notes_admin text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$ BEGIN
  ALTER TABLE public.courses
    ADD CONSTRAINT courses_instructor_fk
    FOREIGN KEY (instructor_id) REFERENCES public.instructors(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_courses_instructor ON public.courses(instructor_id);
CREATE INDEX IF NOT EXISTS idx_courses_partnership ON public.courses(partnership_type);

CREATE TABLE IF NOT EXISTS public.instructor_wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instructor_id uuid NOT NULL UNIQUE REFERENCES public.instructors(id) ON DELETE CASCADE,
  currency text NOT NULL DEFAULT 'USD',
  balance_cents bigint NOT NULL DEFAULT 0,
  pending_cents bigint NOT NULL DEFAULT 0,
  total_earned_cents bigint NOT NULL DEFAULT 0,
  total_paid_out_cents bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instructor_id uuid NOT NULL REFERENCES public.instructors(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  enrollment_id uuid REFERENCES public.course_enrollments(id) ON DELETE SET NULL,
  payout_id uuid,
  tx_type wallet_tx_type NOT NULL,
  status wallet_tx_status NOT NULL DEFAULT 'pending',
  currency text NOT NULL DEFAULT 'USD',
  gross_amount_cents bigint NOT NULL DEFAULT 0,
  platform_share_cents bigint NOT NULL DEFAULT 0,
  platform_flat_fee_cents bigint NOT NULL DEFAULT 0,
  instructor_amount_cents bigint NOT NULL DEFAULT 0,
  share_percent_snapshot numeric(5,2),
  description text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_wtx_instructor ON public.wallet_transactions(instructor_id);
CREATE INDEX IF NOT EXISTS idx_wtx_course ON public.wallet_transactions(course_id);
CREATE INDEX IF NOT EXISTS idx_wtx_enrollment ON public.wallet_transactions(enrollment_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_wtx_earning_per_enrollment
  ON public.wallet_transactions(enrollment_id) WHERE tx_type = 'earning';

CREATE TABLE IF NOT EXISTS public.instructor_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instructor_id uuid NOT NULL REFERENCES public.instructors(id) ON DELETE CASCADE,
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL DEFAULT 'USD',
  status payout_status NOT NULL DEFAULT 'requested',
  method text,
  payout_reference text,
  receipt_url text,
  notes text,
  admin_notes text,
  requested_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  processed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payouts_instructor ON public.instructor_payouts(instructor_id);

DROP TRIGGER IF EXISTS trg_instructors_updated ON public.instructors;
CREATE TRIGGER trg_instructors_updated BEFORE UPDATE ON public.instructors
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_iwallets_updated ON public.instructor_wallets;
CREATE TRIGGER trg_iwallets_updated BEFORE UPDATE ON public.instructor_wallets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_wtx_updated ON public.wallet_transactions;
CREATE TRIGGER trg_wtx_updated BEFORE UPDATE ON public.wallet_transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS trg_payouts_updated ON public.instructor_payouts;
CREATE TRIGGER trg_payouts_updated BEFORE UPDATE ON public.instructor_payouts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.is_instructor_owner(_instructor_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.instructors WHERE id = _instructor_id AND user_id = auth.uid());
$$;
REVOKE EXECUTE ON FUNCTION public.is_instructor_owner(uuid) FROM anon;

CREATE OR REPLACE FUNCTION public.current_instructor_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.instructors WHERE user_id = auth.uid() LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.current_instructor_id() FROM anon;

CREATE OR REPLACE FUNCTION public.create_instructor_wallet()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.instructor_wallets (instructor_id) VALUES (NEW.id)
  ON CONFLICT (instructor_id) DO NOTHING;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_instructor_wallet ON public.instructors;
CREATE TRIGGER trg_instructor_wallet AFTER INSERT ON public.instructors
  FOR EACH ROW EXECUTE FUNCTION public.create_instructor_wallet();

ALTER TABLE public.instructors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instructor_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instructor_payouts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage instructors" ON public.instructors;
CREATE POLICY "Admins manage instructors" ON public.instructors
  FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Instructor views own profile" ON public.instructors;
CREATE POLICY "Instructor views own profile" ON public.instructors
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Instructor updates own profile" ON public.instructors;
CREATE POLICY "Instructor updates own profile" ON public.instructors
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Public views active instructors" ON public.instructors;
CREATE POLICY "Public views active instructors" ON public.instructors
  FOR SELECT TO anon, authenticated USING (active = true);

DROP POLICY IF EXISTS "Admins manage wallets" ON public.instructor_wallets;
CREATE POLICY "Admins manage wallets" ON public.instructor_wallets
  FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Instructor views own wallet" ON public.instructor_wallets;
CREATE POLICY "Instructor views own wallet" ON public.instructor_wallets
  FOR SELECT TO authenticated USING (is_instructor_owner(instructor_id));

DROP POLICY IF EXISTS "Admins manage wallet tx" ON public.wallet_transactions;
CREATE POLICY "Admins manage wallet tx" ON public.wallet_transactions
  FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Instructor views own wallet tx" ON public.wallet_transactions;
CREATE POLICY "Instructor views own wallet tx" ON public.wallet_transactions
  FOR SELECT TO authenticated USING (is_instructor_owner(instructor_id));

DROP POLICY IF EXISTS "Admins manage payouts" ON public.instructor_payouts;
CREATE POLICY "Admins manage payouts" ON public.instructor_payouts
  FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Instructor views own payouts" ON public.instructor_payouts;
CREATE POLICY "Instructor views own payouts" ON public.instructor_payouts
  FOR SELECT TO authenticated USING (is_instructor_owner(instructor_id));

DROP POLICY IF EXISTS "Instructor requests own payout" ON public.instructor_payouts;
CREATE POLICY "Instructor requests own payout" ON public.instructor_payouts
  FOR INSERT TO authenticated
  WITH CHECK (is_instructor_owner(instructor_id) AND status = 'requested');

CREATE OR REPLACE FUNCTION public.distribute_enrollment_revenue(_enrollment_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  e RECORD; c RECORD;
  v_share_percent numeric(5,2);
  v_flat_fee bigint;
  v_platform_cents bigint;
  v_instructor_cents bigint;
  v_tx_id uuid;
  v_existing uuid;
BEGIN
  SELECT * INTO e FROM public.course_enrollments WHERE id = _enrollment_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Enrollment not found'; END IF;
  IF e.status NOT IN ('active','completed') THEN RETURN NULL; END IF;

  SELECT * INTO c FROM public.courses WHERE id = e.course_id;
  IF c.partnership_type <> 'partner' OR c.instructor_id IS NULL THEN RETURN NULL; END IF;

  SELECT id INTO v_existing FROM public.wallet_transactions
    WHERE enrollment_id = _enrollment_id AND tx_type = 'earning';
  IF v_existing IS NOT NULL THEN RETURN v_existing; END IF;

  v_share_percent := COALESCE(c.platform_share_percent,
    (SELECT default_platform_share_percent FROM public.instructors WHERE id = c.instructor_id), 50);
  v_flat_fee := COALESCE(NULLIF(c.platform_flat_fee_cents,0),
    (SELECT default_platform_flat_fee_cents FROM public.instructors WHERE id = c.instructor_id), 0);

  v_platform_cents := FLOOR(e.amount_paid_cents * v_share_percent / 100.0)::bigint + v_flat_fee;
  IF v_platform_cents > e.amount_paid_cents THEN v_platform_cents := e.amount_paid_cents; END IF;
  v_instructor_cents := e.amount_paid_cents - v_platform_cents;

  INSERT INTO public.wallet_transactions (
    instructor_id, course_id, enrollment_id, tx_type, status, currency,
    gross_amount_cents, platform_share_cents, platform_flat_fee_cents,
    instructor_amount_cents, share_percent_snapshot, description
  ) VALUES (
    c.instructor_id, c.id, e.id, 'earning', 'available', e.currency,
    e.amount_paid_cents, v_platform_cents - v_flat_fee, v_flat_fee,
    v_instructor_cents, v_share_percent, 'Enrollment revenue share'
  ) RETURNING id INTO v_tx_id;

  UPDATE public.instructor_wallets
    SET balance_cents = balance_cents + v_instructor_cents,
        total_earned_cents = total_earned_cents + v_instructor_cents
    WHERE instructor_id = c.instructor_id;

  RETURN v_tx_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.distribute_enrollment_revenue(uuid) FROM anon;

CREATE OR REPLACE FUNCTION public.trg_distribute_on_active()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IN ('active','completed')
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
    PERFORM public.distribute_enrollment_revenue(NEW.id);
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_enroll_distribute ON public.course_enrollments;
CREATE TRIGGER trg_enroll_distribute AFTER INSERT OR UPDATE OF status ON public.course_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.trg_distribute_on_active();
