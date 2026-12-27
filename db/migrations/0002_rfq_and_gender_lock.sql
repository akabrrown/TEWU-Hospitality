-- =============================================================================
-- TEWU Hospitality HMS — Migration 0002: Request for Quote (RFQ) + Room Gender Lock
-- Safe, idempotent migration. ZERO mock data inserted.
-- =============================================================================

BEGIN;

-- 1. Extend bookings with Request-for-Quote lifecycle columns & statuses
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS flow_type text NOT NULL DEFAULT 'quote',
  ADD COLUMN IF NOT EXISTS quote_no text,
  ADD COLUMN IF NOT EXISTS quoted_amount_pesewas bigint,
  ADD COLUMN IF NOT EXISTS quote_note text,
  ADD COLUMN IF NOT EXISTS quote_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_verified_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS payment_reference text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bookings_flow_type_chk'
  ) THEN
    ALTER TABLE bookings
      ADD CONSTRAINT bookings_flow_type_chk
      CHECK (flow_type IN ('quote', 'direct'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bookings_quote_no_uidx'
  ) THEN
    ALTER TABLE bookings
      ADD CONSTRAINT bookings_quote_no_uidx UNIQUE (quote_no);
  END IF;
END $$;

-- Update status CHECK constraint to include RFQ lifecycle states
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings
  ADD CONSTRAINT bookings_status_check
  CHECK (status IN (
    'draft',
    'submitted',
    'needs_info',
    'quote_requested',
    'quoted',
    'paid_confirmed',
    'approved',
    'rejected',
    'confirmed',
    'allocated',
    'lapsed',
    'cancelled',
    'active',
    'completed'
  ));

-- Update unique active booking index to include RFQ active states
DROP INDEX IF EXISTS bookings_one_active_per_student_semester_uidx;
CREATE UNIQUE INDEX bookings_one_active_per_student_semester_uidx
  ON bookings (student_id, semester_id)
  WHERE status IN (
    'draft','submitted','needs_info',
    'quote_requested','quoted','paid_confirmed',
    'approved','confirmed','allocated','active'
  );

-- 2. Dynamic Room-Level Same-Gender Lock (prevents mixed-gender shared rooms)
CREATE OR REPLACE FUNCTION enforce_room_gender_lock() RETURNS trigger AS $$
DECLARE
  v_room_id uuid;
  v_capacity int;
  v_incoming_gender text;
  v_existing_gender text;
  v_room_number text;
BEGIN
  IF NEW.status NOT IN ('held', 'confirmed', 'active') THEN
    RETURN NEW;
  END IF;

  SELECT b.room_id, r.capacity, r.room_number
    INTO v_room_id, v_capacity, v_room_number
  FROM beds b
  JOIN rooms r ON r.id = b.room_id
  WHERE b.id = NEW.bed_id;

  -- Serialize concurrent allocations to the same room within this transaction
  PERFORM pg_advisory_xact_lock(hashtext(v_room_id::text || ':' || NEW.semester_id::text));

  -- Private 1-in-1 rooms never have roommate gender conflicts
  IF v_capacity <= 1 THEN
    RETURN NEW;
  END IF;

  SELECT lower(gender) INTO v_incoming_gender FROM students WHERE id = NEW.student_id;

  SELECT lower(s.gender) INTO v_existing_gender
  FROM allocations a
  JOIN beds b ON b.id = a.bed_id
  JOIN students s ON s.id = a.student_id
  WHERE b.room_id = v_room_id
    AND a.semester_id = NEW.semester_id
    AND a.status IN ('held', 'confirmed', 'active')
    AND a.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    AND s.gender IS NOT NULL
  LIMIT 1;

  IF v_existing_gender IS NOT NULL AND v_incoming_gender IS NOT NULL AND v_existing_gender <> v_incoming_gender THEN
    RAISE EXCEPTION 'Room % is currently occupied by a % resident. Assign a %-compatible or empty room.',
      v_room_number, initcap(v_existing_gender), initcap(v_incoming_gender)
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS allocations_gender_lock_trg ON allocations;
CREATE TRIGGER allocations_gender_lock_trg
  BEFORE INSERT OR UPDATE ON allocations
  FOR EACH ROW EXECUTE FUNCTION enforce_room_gender_lock();

-- 3. Complaints table (persisted student/manager complaints)
CREATE TABLE IF NOT EXISTS complaints (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id  uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  subject     text NOT NULL,
  description text NOT NULL,
  status      text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_review','resolved')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;

-- 4. Update active semester & booking settings keys (no mock rows)
INSERT INTO system_settings (key, value, updated_at)
VALUES
  ('allocation_mode', '"manager_assigns"'::jsonb, now()),
  ('active_academic_year', '"2027/2028"'::jsonb, now()),
  ('active_semester_label', '"2027/2028 · Sem 2 Open for Booking"'::jsonb, now())
ON CONFLICT (key) DO NOTHING;

-- 5. Indexes for Manager RFQ Queue & Student Dashboard
CREATE INDEX IF NOT EXISTS bookings_flow_status_idx ON bookings (flow_type, status, created_at DESC);
CREATE INDEX IF NOT EXISTS allocations_student_sem_idx ON allocations (student_id, semester_id, status);

COMMIT;
