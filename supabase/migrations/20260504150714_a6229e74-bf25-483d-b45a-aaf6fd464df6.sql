
ALTER TYPE payout_status ADD VALUE IF NOT EXISTS 'requested';
ALTER TYPE payout_status ADD VALUE IF NOT EXISTS 'approved';
ALTER TYPE payout_status ADD VALUE IF NOT EXISTS 'processing';
ALTER TYPE payout_status ADD VALUE IF NOT EXISTS 'rejected';
ALTER TYPE payout_status ADD VALUE IF NOT EXISTS 'cancelled';
