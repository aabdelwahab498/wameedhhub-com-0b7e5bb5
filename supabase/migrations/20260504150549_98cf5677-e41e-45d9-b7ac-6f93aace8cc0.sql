
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'instructor';

DO $$ BEGIN
  CREATE TYPE course_partnership_type AS ENUM ('normal','partner','private');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE wallet_tx_type AS ENUM ('earning','payout','adjustment','refund','hold','release');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE wallet_tx_status AS ENUM ('pending','available','paid','reversed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payout_status AS ENUM ('requested','approved','processing','paid','rejected','cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
