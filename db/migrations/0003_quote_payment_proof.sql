-- 0003_quote_payment_proof.sql
-- Adds student-submitted payment proof for RFQ bookings.

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS payment_proof_url text,
  ADD COLUMN IF NOT EXISTS payment_proof_submitted_at timestamptz;
