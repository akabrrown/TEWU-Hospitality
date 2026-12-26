-- =============================================================================
-- TEWU Hospitality HMS — Complete PostgreSQL 16 Baseline + Integrity Schema
-- Synthesized from TEWU-SCHEMA-05 + tewu_integrity_enhancements.sql
-- Amounts: integer pesewas (bigint), currency default 'GHS'.
-- Timestamps: timestamptz (UTC stored, displayed in Africa/Accra).
-- =============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- -----------------------------------------------------------------------------
-- 0. Hostels (multi-site ready; single default row at launch)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS hostels (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code        text NOT NULL UNIQUE,
  name        text NOT NULL,
  address     text,
  phone       text,
  email       text,
  status      text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 1. Authentication & RBAC
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email             text UNIQUE,
  phone             text UNIQUE,
  password_hash     text NOT NULL,
  status            text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'deleted')),
  email_verified_at timestamptz,
  phone_verified_at timestamptz,
  mfa_enabled       boolean NOT NULL DEFAULT false,
  mfa_secret        text,
  last_login_at     timestamptz,
  locked_until      timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_contact_chk CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS roles (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL UNIQUE CHECK (name IN ('student','porter','manager','owner','laundry_staff','super_admin')),
  description text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS permissions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key         text NOT NULL UNIQUE,
  description text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id       uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id   uuid NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  hostel_id uuid NOT NULL REFERENCES hostels(id) ON DELETE RESTRICT,
  PRIMARY KEY (user_id, role_id, hostel_id)
);

CREATE TABLE IF NOT EXISTS user_sessions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ip           inet,
  user_agent   text,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  revoked_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. Student Records & Documents
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS institutions (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL UNIQUE,
  short_name text NOT NULL UNIQUE,
  status     text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS programmes (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
  name           text NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, name)
);

CREATE TABLE IF NOT EXISTS academic_levels (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS students (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
  institution_id          uuid NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
  programme_id            uuid REFERENCES programmes(id) ON DELETE RESTRICT,
  academic_level_id       uuid REFERENCES academic_levels(id) ON DELETE RESTRICT,
  student_number          text NOT NULL,
  full_name               text NOT NULL,
  date_of_birth           date NOT NULL,
  gender                  text CHECK (gender IN ('male','female','other')),
  emergency_contact_name  text,
  emergency_contact_phone text,
  next_of_kin             text,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, student_number)
);

CREATE TABLE IF NOT EXISTS student_documents (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id          uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  type                text NOT NULL CHECK (type IN ('national_id','student_id','admission_letter','passport_photo','guardian_consent')),
  storage_path        text NOT NULL,
  mime_type           text NOT NULL,
  size_bytes          bigint NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10485760),
  checksum            text NOT NULL,
  scan_status         text NOT NULL DEFAULT 'pending' CHECK (scan_status IN ('pending','clean','infected','error')),
  verification_status text NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending','verified','rejected')),
  verified_by         uuid REFERENCES users(id) ON DELETE RESTRICT,
  verified_at         timestamptz,
  rejection_reason    text,
  retention_until     timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS guardians (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id          uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  name                text NOT NULL,
  relationship        text NOT NULL,
  phone               text NOT NULL,
  consent_recorded_at timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. Academic Periods
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS academic_years (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hostel_id  uuid NOT NULL REFERENCES hostels(id) ON DELETE RESTRICT,
  label      text NOT NULL,
  starts_on  date NOT NULL,
  ends_on    date NOT NULL,
  status     text NOT NULL DEFAULT 'active' CHECK (status IN ('upcoming','active','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hostel_id, label),
  CHECK (ends_on > starts_on)
);

CREATE TABLE IF NOT EXISTS semesters (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year_id      uuid NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  name                  text NOT NULL,
  starts_on             date NOT NULL,
  ends_on               date NOT NULL,
  period                daterange GENERATED ALWAYS AS (daterange(starts_on, ends_on, '[]')) STORED,
  application_opens_at  timestamptz NOT NULL,
  application_closes_at timestamptz NOT NULL,
  status                text NOT NULL DEFAULT 'open' CHECK (status IN ('upcoming','open','closed')),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on > starts_on),
  CHECK (application_closes_at > application_opens_at),
  CONSTRAINT semesters_no_overlap EXCLUDE USING gist (academic_year_id WITH =, period WITH &&)
);

CREATE TABLE IF NOT EXISTS application_windows (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  semester_id    uuid NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
  institution_id uuid NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
  opens_at       timestamptz NOT NULL,
  closes_at      timestamptz NOT NULL,
  UNIQUE (semester_id, institution_id),
  CHECK (closes_at > opens_at)
);

-- -----------------------------------------------------------------------------
-- 4. Accommodation (Rooms, Beds, Bookings, Allocations)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS room_categories (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hostel_id     uuid NOT NULL REFERENCES hostels(id) ON DELETE RESTRICT,
  slug          text NOT NULL,
  name          text NOT NULL,
  description   text,
  beds_per_room int NOT NULL CHECK (beds_per_room > 0),
  has_kitchen   boolean NOT NULL DEFAULT false,
  status        text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hostel_id, slug)
);

CREATE TABLE IF NOT EXISTS fee_structures (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_category_id    uuid NOT NULL REFERENCES room_categories(id) ON DELETE RESTRICT,
  semester_id         uuid NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
  amount_pesewas      bigint NOT NULL CHECK (amount_pesewas > 0),
  deposit_pesewas     bigint NOT NULL DEFAULT 0 CHECK (deposit_pesewas >= 0),
  min_checkin_pesewas bigint NOT NULL CHECK (min_checkin_pesewas >= 0),
  currency            text NOT NULL DEFAULT 'GHS',
  effective_from      timestamptz NOT NULL DEFAULT now(),
  created_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_category_id, semester_id)
);

CREATE TABLE IF NOT EXISTS rooms (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hostel_id        uuid NOT NULL REFERENCES hostels(id) ON DELETE RESTRICT,
  room_number      text NOT NULL,
  floor            text NOT NULL,
  floor_order      int NOT NULL DEFAULT 0,
  room_category_id uuid NOT NULL REFERENCES room_categories(id) ON DELETE RESTRICT,
  capacity         int NOT NULL CHECK (capacity > 0),
  condition        text NOT NULL DEFAULT 'good' CHECK (condition IN ('good','fair','needs_repair','out_of_service')),
  status           text NOT NULL DEFAULT 'available' CHECK (status IN ('available','maintenance','unavailable')),
  map_x            int NOT NULL DEFAULT 0,
  map_y            int NOT NULL DEFAULT 0,
  map_w            int NOT NULL DEFAULT 1,
  map_h            int NOT NULL DEFAULT 1,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hostel_id, room_number)
);

CREATE TABLE IF NOT EXISTS beds (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id    uuid NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  bed_number text NOT NULL,
  status     text NOT NULL DEFAULT 'available' CHECK (status IN ('available','maintenance','unavailable')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, bed_number)
);

CREATE OR REPLACE FUNCTION enforce_room_bed_capacity() RETURNS trigger AS $$
DECLARE
  v_capacity int;
  v_count int;
BEGIN
  SELECT capacity INTO v_capacity FROM rooms WHERE id = NEW.room_id;
  SELECT COUNT(*) INTO v_count FROM beds WHERE room_id = NEW.room_id;
  IF v_count >= v_capacity THEN
    RAISE EXCEPTION 'Room % already reached bed capacity (%)', NEW.room_id, v_capacity
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS beds_capacity_trg ON beds;
CREATE TRIGGER beds_capacity_trg BEFORE INSERT ON beds
  FOR EACH ROW EXECUTE FUNCTION enforce_room_bed_capacity();

CREATE TABLE IF NOT EXISTS bookings (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_no             text NOT NULL UNIQUE,
  hostel_id              uuid NOT NULL REFERENCES hostels(id) ON DELETE RESTRICT,
  student_id             uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  semester_id            uuid NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
  room_category_id       uuid NOT NULL REFERENCES room_categories(id) ON DELETE RESTRICT,
  status                 text NOT NULL DEFAULT 'draft'
                         CHECK (status IN ('draft','submitted','needs_info','approved','rejected','confirmed','lapsed','cancelled','active','completed')),
  preferences            jsonb NOT NULL DEFAULT '{}',
  submitted_at           timestamptz,
  decided_by             uuid REFERENCES users(id) ON DELETE RESTRICT,
  decided_at             timestamptz,
  decision_reason        text,
  price_snapshot_pesewas bigint CHECK (price_snapshot_pesewas IS NULL OR price_snapshot_pesewas > 0),
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS bookings_one_active_per_student_semester_uidx
  ON bookings (student_id, semester_id)
  WHERE status IN ('draft','submitted','needs_info','approved','confirmed','active');

CREATE TABLE IF NOT EXISTS allocations (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id         uuid NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  student_id         uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  bed_id             uuid NOT NULL REFERENCES beds(id) ON DELETE RESTRICT,
  semester_id        uuid NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
  starts_on          date NOT NULL,
  ends_on            date NOT NULL,
  period             daterange GENERATED ALWAYS AS (daterange(starts_on, ends_on, '[]')) STORED,
  status             text NOT NULL DEFAULT 'held'
                     CHECK (status IN ('held','confirmed','active','completed','released','cancelled')),
  hold_expires_at    timestamptz,
  checked_in_at      timestamptz,
  checked_out_at     timestamptz,
  checkin_condition  jsonb,
  checkout_condition jsonb,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on > starts_on),
  CONSTRAINT allocations_no_bed_overlap
    EXCLUDE USING gist (bed_id WITH =, period WITH &&)
    WHERE (status IN ('held','confirmed','active')),
  CONSTRAINT allocations_one_active_per_student_semester
    EXCLUDE USING gist (student_id WITH =, semester_id WITH =)
    WHERE (status IN ('held','confirmed','active'))
);

CREATE TABLE IF NOT EXISTS room_status_history (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id     uuid NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  from_status text NOT NULL,
  to_status   text NOT NULL,
  reason      text NOT NULL,
  changed_by  uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS waiting_list_entries (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  semester_id      uuid NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
  room_category_id uuid NOT NULL REFERENCES room_categories(id) ON DELETE RESTRICT,
  student_id       uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  position         int NOT NULL,
  offered_at       timestamptz,
  expires_at       timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (semester_id, room_category_id, student_id)
);

-- -----------------------------------------------------------------------------
-- 5. Finance (Append-Only Ledger, Two-State Payments, QR Receipts)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invoices (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no  text NOT NULL UNIQUE,
  hostel_id   uuid NOT NULL REFERENCES hostels(id) ON DELETE RESTRICT,
  booking_id  uuid NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE RESTRICT,
  student_id  uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  semester_id uuid NOT NULL REFERENCES semesters(id) ON DELETE RESTRICT,
  currency    text NOT NULL DEFAULT 'GHS',
  issued_at   timestamptz NOT NULL DEFAULT now(),
  due_at      timestamptz NOT NULL,
  status      text NOT NULL DEFAULT 'open' CHECK (status IN ('open','partially_paid','paid','void')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS invoice_lines (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id     uuid NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  kind           text NOT NULL CHECK (kind IN ('accommodation','deposit','laundry','penalty','damage','adjustment')),
  description    text NOT NULL,
  amount_pesewas bigint NOT NULL,
  created_by     uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id        uuid NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  student_id        uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  amount_pesewas    bigint NOT NULL CHECK (amount_pesewas > 0),
  currency          text NOT NULL DEFAULT 'GHS',
  method            text NOT NULL CHECK (method IN ('momo','card','bank_transfer','cash')),
  payment_channel   text NOT NULL CHECK (payment_channel IN ('online','offline')),
  gateway_status    text NOT NULL DEFAULT 'not_applicable'
                    CHECK (gateway_status IN ('not_applicable','initiated','confirmed','failed','abandoned')),
  gateway_reference text,
  decision          text NOT NULL DEFAULT 'pending'
                    CHECK (decision IN ('pending','approved','rejected','closed')),
  recorded_by       uuid REFERENCES users(id) ON DELETE RESTRICT,
  decided_by        uuid REFERENCES users(id) ON DELETE RESTRICT,
  decided_at        timestamptz,
  decision_note     text,
  proof_path        text,
  idempotency_key   text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payments_decided_fields_chk
    CHECK (decision IN ('pending','closed') OR (decided_by IS NOT NULL AND decided_at IS NOT NULL)),
  CONSTRAINT payments_reject_needs_reason_chk
    CHECK (decision <> 'rejected' OR (decision_note IS NOT NULL AND length(trim(decision_note)) > 0)),
  CONSTRAINT payments_no_self_approval_chk
    CHECK (decided_by IS NULL OR recorded_by IS NULL OR decided_by <> recorded_by),
  CONSTRAINT payments_online_approval_needs_gateway_chk
    CHECK (decision <> 'approved' OR payment_channel <> 'online' OR gateway_status = 'confirmed')
);

CREATE OR REPLACE FUNCTION payments_guard() RETURNS trigger AS $$
BEGIN
  IF OLD.decision IN ('approved','rejected') AND
     (NEW.decision IS DISTINCT FROM OLD.decision
      OR NEW.amount_pesewas IS DISTINCT FROM OLD.amount_pesewas
      OR NEW.invoice_id IS DISTINCT FROM OLD.invoice_id) THEN
    RAISE EXCEPTION 'payment % is already decided; use a reversing entry', OLD.id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS payments_guard_trg ON payments;
CREATE TRIGGER payments_guard_trg BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION payments_guard();

CREATE TABLE IF NOT EXISTS payment_events (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider     text NOT NULL,
  event_id     text NOT NULL,
  payment_id   uuid REFERENCES payments(id) ON DELETE RESTRICT,
  event_type   text NOT NULL,
  payload      jsonb NOT NULL,
  received_at  timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  UNIQUE (provider, event_id)
);

CREATE TABLE IF NOT EXISTS receipts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_no  text NOT NULL UNIQUE,
  payment_id  uuid NOT NULL UNIQUE REFERENCES payments(id) ON DELETE RESTRICT,
  public_code text NOT NULL UNIQUE,
  pdf_path    text,
  issued_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS refunds (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id     uuid NOT NULL REFERENCES payments(id) ON DELETE RESTRICT,
  invoice_id     uuid NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  amount_pesewas bigint NOT NULL CHECK (amount_pesewas > 0),
  reason         text NOT NULL,
  status         text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','disbursed')),
  requested_by   uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approved_by    uuid REFERENCES users(id) ON DELETE RESTRICT,
  approved_at    timestamptz,
  reference      text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT refunds_two_person_chk CHECK (approved_by IS NULL OR approved_by <> requested_by)
);

CREATE TABLE IF NOT EXISTS expenses (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hostel_id      uuid NOT NULL REFERENCES hostels(id) ON DELETE RESTRICT,
  category       text NOT NULL,
  amount_pesewas bigint NOT NULL CHECK (amount_pesewas > 0),
  incurred_on    date NOT NULL,
  description    text NOT NULL,
  receipt_path   text,
  recorded_by    uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approved_by    uuid REFERENCES users(id) ON DELETE RESTRICT,
  status         text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT expenses_two_person_chk CHECK (approved_by IS NULL OR approved_by <> recorded_by)
);

CREATE TABLE IF NOT EXISTS reconciliation_runs (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_on                 date NOT NULL UNIQUE,
  gateway_total_pesewas  bigint NOT NULL,
  approved_total_pesewas bigint NOT NULL,
  difference_pesewas     bigint NOT NULL,
  status                 text NOT NULL CHECK (status IN ('matched','mismatch')),
  notes                  text,
  created_at             timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 6. Laundry, Staff, Maintenance, Operations, Comms, Tasks
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS laundry_services (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL UNIQUE,
  unit          text NOT NULL CHECK (unit IN ('item','kg')),
  price_pesewas bigint NOT NULL CHECK (price_pesewas >= 0),
  active        boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS laundry_requests (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id      uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  status          text NOT NULL DEFAULT 'requested'
                  CHECK (status IN ('requested','received','washing','ready','collected','cancelled')),
  item_count      int NOT NULL CHECK (item_count > 0),
  verified_count  int,
  tag_no          text,
  notes           text,
  requested_at    timestamptz NOT NULL DEFAULT now(),
  received_at     timestamptz,
  ready_at        timestamptz,
  collected_at    timestamptz,
  handled_by      uuid REFERENCES users(id) ON DELETE RESTRICT,
  invoice_line_id uuid REFERENCES invoice_lines(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS staff_profiles (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
  hostel_id  uuid NOT NULL REFERENCES hostels(id) ON DELETE RESTRICT,
  job_title  text NOT NULL,
  phone      text,
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  status     text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive'))
);

CREATE TABLE IF NOT EXISTS maintenance_requests (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id        uuid NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  reported_by    uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  category       text NOT NULL,
  description    text NOT NULL,
  priority       text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
  status         text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
  assigned_to    uuid REFERENCES users(id) ON DELETE RESTRICT,
  resolved_at    timestamptz,
  reopened_count int NOT NULL DEFAULT 0,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS room_inspections (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id                uuid NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  inspector_id           uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  inspected_at           timestamptz NOT NULL DEFAULT now(),
  checklist              jsonb NOT NULL DEFAULT '{}',
  score                  int NOT NULL CHECK (score BETWEEN 0 AND 100),
  photos                 jsonb NOT NULL DEFAULT '[]',
  synced_from_offline_at timestamptz
);

CREATE TABLE IF NOT EXISTS visitors (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_name    text NOT NULL,
  id_type         text NOT NULL,
  id_last4        text NOT NULL CHECK (length(id_last4) = 4),
  host_student_id uuid NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  time_in         timestamptz NOT NULL DEFAULT now(),
  time_out        timestamptz,
  logged_by       uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS security_incidents (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  severity    text NOT NULL CHECK (severity IN ('low','medium','high')),
  description text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  reported_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status      text NOT NULL DEFAULT 'open' CHECK (status IN ('open','investigating','resolved')),
  follow_up   text
);

CREATE TABLE IF NOT EXISTS announcements (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title        text NOT NULL,
  body         text NOT NULL,
  audience     jsonb NOT NULL DEFAULT '{"scope":"all"}',
  published_at timestamptz NOT NULL DEFAULT now(),
  created_by   uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       text NOT NULL,
  title      text NOT NULL,
  body       text NOT NULL,
  read_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notification_outbox (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  channel         text NOT NULL CHECK (channel IN ('in_app','email','sms')),
  template        text NOT NULL,
  payload         jsonb NOT NULL DEFAULT '{}',
  status          text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','failed','cancelled')),
  attempts        int NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  sent_at         timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 7. Administration, Audit, Idempotency & Privacy
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_logs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id    uuid REFERENCES users(id) ON DELETE RESTRICT,
  actor_role  text NOT NULL,
  action      text NOT NULL,
  object_type text NOT NULL,
  object_id   text NOT NULL,
  old_values  jsonb,
  new_values  jsonb,
  ip_address  inet,
  request_id  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION activity_logs_immutable() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'activity_logs is append-only';
END $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS activity_logs_no_change ON activity_logs;
CREATE TRIGGER activity_logs_no_change BEFORE UPDATE OR DELETE ON activity_logs
  FOR EACH ROW EXECUTE FUNCTION activity_logs_immutable();

CREATE TABLE IF NOT EXISTS system_settings (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key             text NOT NULL,
  route           text NOT NULL,
  request_hash    text NOT NULL,
  response_status int,
  response_body   jsonb,
  created_at      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);

CREATE TABLE IF NOT EXISTS consent_records (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_type text NOT NULL CHECK (document_type IN ('terms','privacy','house_rules','marketing_sms','marketing_email','guardian')),
  version       text NOT NULL,
  accepted      boolean NOT NULL,
  accepted_at   timestamptz NOT NULL DEFAULT now(),
  ip_address    inet,
  user_agent    text
);

CREATE TABLE IF NOT EXISTS data_requests (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  request_type text NOT NULL CHECK (request_type IN ('access','correction','deletion','objection')),
  status       text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_review','completed','declined')),
  due_at       timestamptz NOT NULL,
  handled_by   uuid REFERENCES users(id) ON DELETE RESTRICT,
  outcome_note text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  closed_at    timestamptz
);

-- -----------------------------------------------------------------------------
-- 8. Derived Views, Materialized Views & Indexes
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW invoice_balances AS
SELECT i.id AS invoice_id,
       i.student_id,
       i.semester_id,
       COALESCE(l.lines_total, 0) AS charged_pesewas,
       COALESCE(p.paid_total, 0) AS paid_pesewas,
       COALESCE(r.refunded_total, 0) AS refunded_pesewas,
       COALESCE(l.lines_total, 0) - COALESCE(p.paid_total, 0) + COALESCE(r.refunded_total, 0) AS balance_pesewas
FROM invoices i
LEFT JOIN (SELECT invoice_id, SUM(amount_pesewas) AS lines_total FROM invoice_lines GROUP BY invoice_id) l ON l.invoice_id = i.id
LEFT JOIN (SELECT invoice_id, SUM(amount_pesewas) AS paid_total FROM payments WHERE decision = 'approved' GROUP BY invoice_id) p ON p.invoice_id = i.id
LEFT JOIN (SELECT invoice_id, SUM(amount_pesewas) AS refunded_total FROM refunds WHERE status = 'approved' GROUP BY invoice_id) r ON r.invoice_id = i.id;

CREATE MATERIALIZED VIEW IF NOT EXISTS mv_occupancy AS
SELECT a.semester_id, rc.id AS room_category_id, rc.name AS room_category,
       COUNT(*) FILTER (WHERE a.status IN ('confirmed','active')) AS occupied_beds,
       COUNT(*) FILTER (WHERE a.status = 'held') AS held_beds
FROM allocations a
JOIN beds b ON b.id = a.bed_id
JOIN rooms r ON r.id = b.room_id
JOIN room_categories rc ON rc.id = r.room_category_id
GROUP BY a.semester_id, rc.id, rc.name;
CREATE UNIQUE INDEX IF NOT EXISTS mv_occupancy_uidx ON mv_occupancy (semester_id, room_category_id);

CREATE MATERIALIZED VIEW IF NOT EXISTS mv_revenue_daily AS
SELECT date_trunc('day', decided_at)::date AS day,
       SUM(amount_pesewas) AS approved_pesewas,
       COUNT(*) AS payments
FROM payments WHERE decision = 'approved'
GROUP BY 1;
CREATE UNIQUE INDEX IF NOT EXISTS mv_revenue_daily_uidx ON mv_revenue_daily (day);

CREATE INDEX IF NOT EXISTS allocations_hold_expiry_idx ON allocations (hold_expires_at) WHERE status = 'held';
CREATE INDEX IF NOT EXISTS payments_pending_queue_idx ON payments (created_at) WHERE decision = 'pending';
CREATE INDEX IF NOT EXISTS payments_invoice_idx ON payments (invoice_id, decision);
CREATE UNIQUE INDEX IF NOT EXISTS payments_gateway_ref_uidx ON payments (gateway_reference) WHERE gateway_reference IS NOT NULL;
CREATE INDEX IF NOT EXISTS idempotency_keys_age_idx ON idempotency_keys (created_at);
CREATE INDEX IF NOT EXISTS notification_outbox_due_idx ON notification_outbox (next_attempt_at) WHERE status = 'queued';
CREATE INDEX IF NOT EXISTS consent_records_user_idx ON consent_records (user_id, document_type, accepted_at DESC);
CREATE INDEX IF NOT EXISTS activity_logs_object_idx ON activity_logs (object_type, object_id, created_at DESC);
CREATE INDEX IF NOT EXISTS activity_logs_actor_idx ON activity_logs (actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS students_name_trgm_idx ON students USING gin (full_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS students_number_idx ON students (institution_id, student_number);
CREATE INDEX IF NOT EXISTS bookings_semester_status_idx ON bookings (semester_id, status);
CREATE INDEX IF NOT EXISTS invoices_student_idx ON invoices (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS beds_room_idx ON beds (room_id);
CREATE INDEX IF NOT EXISTS maintenance_open_idx ON maintenance_requests (status, priority) WHERE status <> 'closed';

COMMIT;
