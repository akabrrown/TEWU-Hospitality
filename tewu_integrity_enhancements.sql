-- TEWU HMS: integrity and performance enhancements (delta migration)
-- Run AFTER reconciling with the original 882-line schema (see TEWU-SCHEMA-05, section 10).
-- Table and column names follow the design-decisions note; adjust if the original differs.
-- Amounts are integer pesewas (bigint). All timestamps are timestamptz.

BEGIN;

CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. One bed, one student, one period: database-enforced --------------------
ALTER TABLE allocations
  ADD COLUMN IF NOT EXISTS hold_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS period daterange
    GENERATED ALWAYS AS (daterange(starts_on, ends_on, '[]')) STORED;

ALTER TABLE allocations
  ADD CONSTRAINT allocations_no_bed_overlap
  EXCLUDE USING gist (bed_id WITH =, period WITH &&)
  WHERE (status IN ('held', 'confirmed', 'active'));

ALTER TABLE allocations
  ADD CONSTRAINT allocations_one_active_per_student_semester
  EXCLUDE USING gist (student_id WITH =, semester_id WITH =)
  WHERE (status IN ('held', 'confirmed', 'active'));

CREATE INDEX IF NOT EXISTS allocations_hold_expiry_idx
  ON allocations (hold_expires_at) WHERE status = 'held';

-- 2. Payments: two independent states and approval rules ---------------------
ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS gateway_status text NOT NULL DEFAULT 'not_applicable',
  ADD COLUMN IF NOT EXISTS decision text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS recorded_by uuid REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS decided_by uuid REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS decided_at timestamptz,
  ADD COLUMN IF NOT EXISTS decision_note text;

ALTER TABLE payments
  ADD CONSTRAINT payments_gateway_status_chk
    CHECK (gateway_status IN ('not_applicable','initiated','confirmed','failed','abandoned')),
  ADD CONSTRAINT payments_decision_chk
    CHECK (decision IN ('pending','approved','rejected','closed')),
  ADD CONSTRAINT payments_amount_positive_chk CHECK (amount_pesewas > 0),
  ADD CONSTRAINT payments_decided_fields_chk
    CHECK (decision IN ('pending','closed') OR (decided_by IS NOT NULL AND decided_at IS NOT NULL)),
  ADD CONSTRAINT payments_reject_needs_reason_chk
    CHECK (decision <> 'rejected' OR (decision_note IS NOT NULL AND length(trim(decision_note)) > 0)),
  ADD CONSTRAINT payments_no_self_approval_chk
    CHECK (decided_by IS NULL OR recorded_by IS NULL OR decided_by <> recorded_by),
  ADD CONSTRAINT payments_online_approval_needs_gateway_chk
    CHECK (decision <> 'approved' OR payment_channel <> 'online' OR gateway_status = 'confirmed');

-- decisions and money fields are immutable once set
CREATE OR REPLACE FUNCTION payments_guard() RETURNS trigger AS $$
BEGIN
  IF OLD.decision IN ('approved','rejected') AND
     (NEW.decision IS DISTINCT FROM OLD.decision OR NEW.amount_pesewas IS DISTINCT FROM OLD.amount_pesewas
      OR NEW.invoice_id IS DISTINCT FROM OLD.invoice_id) THEN
    RAISE EXCEPTION 'payment % is already decided; use a reversing entry', OLD.id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS payments_guard_trg ON payments;
CREATE TRIGGER payments_guard_trg BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION payments_guard();

CREATE INDEX IF NOT EXISTS payments_pending_queue_idx
  ON payments (created_at) WHERE decision = 'pending';
CREATE INDEX IF NOT EXISTS payments_invoice_idx ON payments (invoice_id, decision);
CREATE UNIQUE INDEX IF NOT EXISTS payments_gateway_ref_uidx
  ON payments (gateway_reference) WHERE gateway_reference IS NOT NULL;

-- 3. Gateway events: store once, process once -------------------------------
CREATE TABLE IF NOT EXISTS payment_events (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider      text NOT NULL,
  event_id      text NOT NULL,
  payment_id    uuid REFERENCES payments(id),
  event_type    text NOT NULL,
  payload       jsonb NOT NULL,
  received_at   timestamptz NOT NULL DEFAULT now(),
  processed_at  timestamptz,
  UNIQUE (provider, event_id)
);

-- 4. Idempotency for money-creating requests --------------------------------
CREATE TABLE IF NOT EXISTS idempotency_keys (
  user_id          uuid NOT NULL REFERENCES users(id),
  key              text NOT NULL,
  route            text NOT NULL,
  request_hash     text NOT NULL,
  response_status  int,
  response_body    jsonb,
  created_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);
CREATE INDEX IF NOT EXISTS idempotency_keys_age_idx ON idempotency_keys (created_at);

-- 5. Balances are derived, never stored --------------------------------------
CREATE OR REPLACE VIEW invoice_balances AS
SELECT i.id AS invoice_id,
       i.student_id,
       i.semester_id,
       COALESCE(l.lines_total, 0)        AS charged_pesewas,
       COALESCE(p.paid_total, 0)         AS paid_pesewas,
       COALESCE(r.refunded_total, 0)     AS refunded_pesewas,
       COALESCE(l.lines_total, 0) - COALESCE(p.paid_total, 0) + COALESCE(r.refunded_total, 0) AS balance_pesewas
FROM invoices i
LEFT JOIN (SELECT invoice_id, SUM(amount_pesewas) AS lines_total FROM invoice_lines GROUP BY invoice_id) l ON l.invoice_id = i.id
LEFT JOIN (SELECT invoice_id, SUM(amount_pesewas) AS paid_total FROM payments WHERE decision = 'approved' GROUP BY invoice_id) p ON p.invoice_id = i.id
LEFT JOIN (SELECT invoice_id, SUM(amount_pesewas) AS refunded_total FROM refunds WHERE status = 'approved' GROUP BY invoice_id) r ON r.invoice_id = i.id;

-- 6. Receipts: verifiable by public code -------------------------------------
ALTER TABLE receipts
  ADD COLUMN IF NOT EXISTS public_code text,
  ADD COLUMN IF NOT EXISTS pdf_path text;
CREATE UNIQUE INDEX IF NOT EXISTS receipts_public_code_uidx ON receipts (public_code);
CREATE UNIQUE INDEX IF NOT EXISTS receipts_payment_uidx ON receipts (payment_id);

-- 7. Notification outbox -------------------------------------------------------
CREATE TABLE IF NOT EXISTS notification_outbox (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES users(id),
  channel          text NOT NULL CHECK (channel IN ('in_app','email','sms')),
  template         text NOT NULL,
  payload          jsonb NOT NULL DEFAULT '{}',
  status           text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','failed','cancelled')),
  attempts         int NOT NULL DEFAULT 0,
  next_attempt_at  timestamptz NOT NULL DEFAULT now(),
  sent_at          timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notification_outbox_due_idx
  ON notification_outbox (next_attempt_at) WHERE status = 'queued';

-- 8. Consent and data-subject requests ---------------------------------------
CREATE TABLE IF NOT EXISTS consent_records (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES users(id),
  document_type  text NOT NULL CHECK (document_type IN ('terms','privacy','house_rules','marketing_sms','marketing_email','guardian')),
  version        text NOT NULL,
  accepted       boolean NOT NULL,
  accepted_at    timestamptz NOT NULL DEFAULT now(),
  ip_address     inet,
  user_agent     text
);
CREATE INDEX IF NOT EXISTS consent_records_user_idx ON consent_records (user_id, document_type, accepted_at DESC);

CREATE TABLE IF NOT EXISTS data_requests (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES users(id),
  request_type  text NOT NULL CHECK (request_type IN ('access','correction','deletion','objection')),
  status        text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_review','completed','declined')),
  due_at        timestamptz NOT NULL,
  handled_by    uuid REFERENCES users(id),
  outcome_note  text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  closed_at     timestamptz
);

-- 9. Audit log: append-only ----------------------------------------------------
CREATE OR REPLACE FUNCTION activity_logs_immutable() RETURNS trigger AS $$
BEGIN RAISE EXCEPTION 'activity_logs is append-only'; END $$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS activity_logs_no_change ON activity_logs;
CREATE TRIGGER activity_logs_no_change BEFORE UPDATE OR DELETE ON activity_logs
  FOR EACH ROW EXECUTE FUNCTION activity_logs_immutable();
CREATE INDEX IF NOT EXISTS activity_logs_object_idx ON activity_logs (object_type, object_id, created_at DESC);
CREATE INDEX IF NOT EXISTS activity_logs_actor_idx ON activity_logs (actor_id, created_at DESC);

-- 10. Search and list performance ----------------------------------------------
CREATE INDEX IF NOT EXISTS students_name_trgm_idx ON students USING gin (full_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS students_number_idx ON students (institution_id, student_number);
CREATE INDEX IF NOT EXISTS bookings_semester_status_idx ON bookings (semester_id, status);
CREATE INDEX IF NOT EXISTS invoices_student_idx ON invoices (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS beds_room_idx ON beds (room_id);
CREATE INDEX IF NOT EXISTS maintenance_open_idx ON maintenance_requests (status, priority) WHERE status <> 'closed';

-- 11. Dashboard summaries (refresh on schedule) --------------------------------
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
SELECT date_trunc('day', decided_at)::date AS day, SUM(amount_pesewas) AS approved_pesewas, COUNT(*) AS payments
FROM payments WHERE decision = 'approved'
GROUP BY 1;
CREATE UNIQUE INDEX IF NOT EXISTS mv_revenue_daily_uidx ON mv_revenue_daily (day);

COMMIT;
-- Refresh: REFRESH MATERIALIZED VIEW CONCURRENTLY mv_occupancy; (scheduler, every few minutes)
-- Least privilege: the application role must have no UPDATE or DELETE on payments decisions beyond the guarded path,
-- and no DELETE on activity_logs, payment_events or consent_records.
