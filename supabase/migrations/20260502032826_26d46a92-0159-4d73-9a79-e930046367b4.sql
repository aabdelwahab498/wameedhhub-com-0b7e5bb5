
-- Step 1: add the new enum value in its own migration
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'proof_type' AND e.enumlabel = 'course_enrollment'
  ) THEN
    ALTER TYPE proof_type ADD VALUE 'course_enrollment';
  END IF;
END $$;
