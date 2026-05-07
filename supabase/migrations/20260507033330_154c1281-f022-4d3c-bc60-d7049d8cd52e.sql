
-- Enrollment mode enum
DO $$ BEGIN
  CREATE TYPE public.enrollment_mode AS ENUM ('recorded','live');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Courses: live/recorded settings
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS recorded_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS live_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS live_price_cents bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS live_currency text NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS live_seats_total integer,
  ADD COLUMN IF NOT EXISTS live_seats_taken integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS live_starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS live_schedule_notes_en text,
  ADD COLUMN IF NOT EXISTS live_schedule_notes_ar text;

-- Enrollments: mode
ALTER TABLE public.course_enrollments
  ADD COLUMN IF NOT EXISTS enrollment_mode public.enrollment_mode NOT NULL DEFAULT 'recorded';

-- Maintain live_seats_taken counter
CREATE OR REPLACE FUNCTION public.refresh_course_live_seats(_course_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.courses c
  SET live_seats_taken = (
    SELECT COUNT(*) FROM public.course_enrollments e
    WHERE e.course_id = _course_id
      AND e.enrollment_mode = 'live'
      AND e.status IN ('pending_payment','active','completed')
  )
  WHERE c.id = _course_id;
END $$;

CREATE OR REPLACE FUNCTION public.trg_refresh_course_live_seats()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.refresh_course_live_seats(OLD.course_id);
    RETURN OLD;
  ELSE
    PERFORM public.refresh_course_live_seats(NEW.course_id);
    IF TG_OP = 'UPDATE' AND OLD.course_id IS DISTINCT FROM NEW.course_id THEN
      PERFORM public.refresh_course_live_seats(OLD.course_id);
    END IF;
    RETURN NEW;
  END IF;
END $$;

DROP TRIGGER IF EXISTS course_enrollments_live_seats ON public.course_enrollments;
CREATE TRIGGER course_enrollments_live_seats
AFTER INSERT OR UPDATE OR DELETE ON public.course_enrollments
FOR EACH ROW EXECUTE FUNCTION public.trg_refresh_course_live_seats();

-- Block new live enrollments when seats are full (validation trigger; also enforces mode is allowed)
CREATE OR REPLACE FUNCTION public.validate_course_enrollment_mode()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE c RECORD;
BEGIN
  SELECT live_enabled, recorded_enabled, live_seats_total, live_seats_taken
    INTO c FROM public.courses WHERE id = NEW.course_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course not found';
  END IF;

  IF NEW.enrollment_mode = 'live' THEN
    IF NOT c.live_enabled THEN
      RAISE EXCEPTION 'Live enrollment is not enabled for this course';
    END IF;
    IF c.live_seats_total IS NOT NULL AND c.live_seats_taken >= c.live_seats_total THEN
      RAISE EXCEPTION 'Live seats are full for this course';
    END IF;
  ELSIF NEW.enrollment_mode = 'recorded' THEN
    IF NOT c.recorded_enabled THEN
      RAISE EXCEPTION 'Recorded enrollment is not enabled for this course';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS course_enrollments_validate_mode ON public.course_enrollments;
CREATE TRIGGER course_enrollments_validate_mode
BEFORE INSERT ON public.course_enrollments
FOR EACH ROW EXECUTE FUNCTION public.validate_course_enrollment_mode();
