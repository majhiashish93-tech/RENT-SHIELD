-- ====================================================================
-- RentShield Phase 5: Real Rent, Utility Bill & Security Deposit Management
-- Migration: 20261018_phase5_financial_management.sql
-- ====================================================================

-- 1. Helper function to derive payment status dynamically
CREATE OR REPLACE FUNCTION public.derive_payment_status(
  p_amount_due NUMERIC,
  p_amount_paid NUMERIC,
  p_due_date DATE
)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF COALESCE(p_amount_paid, 0) >= COALESCE(p_amount_due, 0) AND COALESCE(p_amount_due, 0) > 0 THEN
    RETURN 'paid';
  ELSIF COALESCE(p_amount_paid, 0) > 0 AND p_due_date < CURRENT_DATE THEN
    RETURN 'overdue';
  ELSIF COALESCE(p_amount_paid, 0) > 0 THEN
    RETURN 'partially_paid';
  ELSIF p_due_date < CURRENT_DATE THEN
    RETURN 'overdue';
  ELSE
    RETURN 'pending';
  END IF;
END;
$$;

-- 2. Safely deduplicate any existing rent_payments before creating the unique index
-- Keeps the record with the highest amount_paid (or the most recent if equal)
DELETE FROM public.rent_payments
WHERE id IN (
  SELECT id FROM (
    SELECT id,
           ROW_NUMBER() OVER (
             PARTITION BY tenancy_id, billing_period 
             ORDER BY COALESCE(amount_paid, 0) DESC, created_at DESC
           ) as rn
    FROM public.rent_payments
  ) duplicates
  WHERE duplicates.rn > 1
);

-- Ensure Unique Constraint on Rent Payments per Tenancy & Billing Period
CREATE UNIQUE INDEX IF NOT EXISTS idx_rent_payments_tenancy_period 
  ON public.rent_payments(tenancy_id, billing_period);

-- 3. Rent Payment Transactions Table (Audit trail for multiple & partial payments, corrections)
CREATE TABLE IF NOT EXISTS public.rent_payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rent_payment_id UUID NOT NULL REFERENCES public.rent_payments(id) ON DELETE CASCADE,
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('UPI', 'NetBanking', 'Credit/Debit Card', 'Cash', 'Cheque', 'Split UPI Settlement')),
  payment_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  transaction_ref TEXT,
  receipt_number TEXT UNIQUE NOT NULL,
  recorded_by UUID NOT NULL REFERENCES public.profiles(id),
  notes TEXT,
  is_reversal BOOLEAN NOT NULL DEFAULT false,
  reversal_reason TEXT,
  reversed_at TIMESTAMPTZ,
  reversed_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_rpt_rent_payment ON public.rent_payment_transactions(rent_payment_id);
CREATE INDEX IF NOT EXISTS idx_rpt_tenancy ON public.rent_payment_transactions(tenancy_id);
CREATE INDEX IF NOT EXISTS idx_rpt_receipt ON public.rent_payment_transactions(receipt_number);
CREATE INDEX IF NOT EXISTS idx_rpt_reversal ON public.rent_payment_transactions(is_reversal);

-- 4. Enable RLS on Rent Payment Transactions
ALTER TABLE public.rent_payment_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tenancy parties view rent payment transactions" ON public.rent_payment_transactions;
CREATE POLICY "Tenancy parties view rent payment transactions"
  ON public.rent_payment_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.rent_payment_transactions.tenancy_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties insert rent payment transactions" ON public.rent_payment_transactions;
CREATE POLICY "Tenancy parties insert rent payment transactions"
  ON public.rent_payment_transactions FOR INSERT
  WITH CHECK (
    auth.uid() = recorded_by AND
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.rent_payment_transactions.tenancy_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Landlords reverse rent payment transactions" ON public.rent_payment_transactions;
CREATE POLICY "Landlords reverse rent payment transactions"
  ON public.rent_payment_transactions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.rent_payment_transactions.tenancy_id
      AND t.landlord_id = auth.uid()
    )
  );

-- 5. Extend Utility Bills for Partial Payments
ALTER TABLE public.utility_bills 
  ADD COLUMN IF NOT EXISTS amount_paid NUMERIC(10, 2) NOT NULL DEFAULT 0;

ALTER TABLE public.utility_bills 
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

ALTER TABLE public.utility_bills 
  DROP CONSTRAINT IF EXISTS utility_bills_status_check;

ALTER TABLE public.utility_bills 
  ADD CONSTRAINT utility_bills_status_check 
  CHECK (status IN ('paid', 'pending', 'overdue', 'partially_paid'));

-- Safely deduplicate any existing utility_bills before creating the unique index
DELETE FROM public.utility_bills
WHERE id IN (
  SELECT id FROM (
    SELECT id,
           ROW_NUMBER() OVER (
             PARTITION BY tenancy_id, billing_period, utility_type 
             ORDER BY COALESCE(amount_paid, 0) DESC, created_at DESC
           ) as rn
    FROM public.utility_bills
  ) duplicates
  WHERE duplicates.rn > 1
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_utility_bills_tenancy_period_type
  ON public.utility_bills(tenancy_id, billing_period, utility_type);

-- 6. Utility Payment Transactions Table
CREATE TABLE IF NOT EXISTS public.utility_payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  utility_bill_id UUID NOT NULL REFERENCES public.utility_bills(id) ON DELETE CASCADE,
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('UPI', 'NetBanking', 'Credit/Debit Card', 'Cash', 'Cheque', 'Split UPI Settlement')),
  payment_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  transaction_ref TEXT,
  receipt_number TEXT UNIQUE NOT NULL,
  recorded_by UUID NOT NULL REFERENCES public.profiles(id),
  notes TEXT,
  is_reversal BOOLEAN NOT NULL DEFAULT false,
  reversal_reason TEXT,
  reversed_at TIMESTAMPTZ,
  reversed_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_upt_utility_bill ON public.utility_payment_transactions(utility_bill_id);
CREATE INDEX IF NOT EXISTS idx_upt_tenancy ON public.utility_payment_transactions(tenancy_id);

ALTER TABLE public.utility_payment_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tenancy parties view utility payment transactions" ON public.utility_payment_transactions;
CREATE POLICY "Tenancy parties view utility payment transactions"
  ON public.utility_payment_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.utility_payment_transactions.tenancy_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties insert utility payment transactions" ON public.utility_payment_transactions;
CREATE POLICY "Tenancy parties insert utility payment transactions"
  ON public.utility_payment_transactions FOR INSERT
  WITH CHECK (
    auth.uid() = recorded_by AND
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.utility_payment_transactions.tenancy_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

-- 7. Security Deposit Transactions Table (Audit trail for deductions and refunds)
CREATE TABLE IF NOT EXISTS public.security_deposit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  security_deposit_id UUID NOT NULL REFERENCES public.security_deposits(id) ON DELETE CASCADE,
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('deposit_received', 'deduction', 'refund')),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  reason TEXT,
  payment_method TEXT,
  transaction_ref TEXT,
  recorded_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_sdt_deposit ON public.security_deposit_transactions(security_deposit_id);
CREATE INDEX IF NOT EXISTS idx_sdt_tenancy ON public.security_deposit_transactions(tenancy_id);

ALTER TABLE public.security_deposit_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tenancy parties view deposit transactions" ON public.security_deposit_transactions;
CREATE POLICY "Tenancy parties view deposit transactions"
  ON public.security_deposit_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.security_deposit_transactions.tenancy_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Landlords manage deposit transactions" ON public.security_deposit_transactions;
CREATE POLICY "Landlords manage deposit transactions"
  ON public.security_deposit_transactions FOR INSERT
  WITH CHECK (
    auth.uid() = recorded_by AND
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.security_deposit_transactions.tenancy_id
      AND t.landlord_id = auth.uid()
    )
  );

-- 8. Stored Procedure: record_rent_payment_transaction
CREATE OR REPLACE FUNCTION public.record_rent_payment_transaction(
  p_rent_payment_id UUID,
  p_amount NUMERIC,
  p_payment_method TEXT,
  p_transaction_ref TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_payment_date TIMESTAMPTZ DEFAULT now()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_payment RECORD;
  v_tenancy RECORD;
  v_new_total_paid NUMERIC;
  v_new_status TEXT;
  v_receipt_no TEXT;
  v_txn_id UUID;
  v_now TIMESTAMPTZ := now();
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required to record payments';
  END IF;

  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero';
  END IF;

  SELECT * INTO v_payment 
  FROM public.rent_payments 
  WHERE id = p_rent_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Rent obligation not found';
  END IF;

  SELECT * INTO v_tenancy 
  FROM public.tenancies 
  WHERE id = v_payment.tenancy_id;

  IF v_caller <> v_tenancy.landlord_id AND v_caller <> v_tenancy.tenant_id THEN
    RAISE EXCEPTION 'Unauthorized to record payments for this tenancy';
  END IF;

  -- Generate unique receipt number
  v_receipt_no := 'RSH-RCP-' || UPPER(SUBSTRING(gen_random_uuid()::TEXT FROM 1 FOR 8));

  -- Insert payment transaction
  INSERT INTO public.rent_payment_transactions (
    rent_payment_id,
    tenancy_id,
    amount,
    payment_method,
    payment_date,
    transaction_ref,
    receipt_number,
    recorded_by,
    notes,
    created_at
  )
  VALUES (
    p_rent_payment_id,
    v_payment.tenancy_id,
    p_amount,
    p_payment_method,
    COALESCE(p_payment_date, v_now),
    COALESCE(NULLIF(TRIM(p_transaction_ref), ''), 'MANUAL-ENTRY'),
    v_receipt_no,
    v_caller,
    p_notes,
    v_now
  )
  RETURNING id INTO v_txn_id;

  -- Calculate sum of non-reversed transactions
  SELECT COALESCE(SUM(amount), 0) INTO v_new_total_paid
  FROM public.rent_payment_transactions
  WHERE rent_payment_id = p_rent_payment_id AND is_reversal = false;

  -- Derive new status
  v_new_status := public.derive_payment_status(v_payment.amount_due, v_new_total_paid, v_payment.due_date);

  -- Update parent obligation
  UPDATE public.rent_payments
  SET
    amount_paid = v_new_total_paid,
    status = v_new_status,
    payment_date = COALESCE(p_payment_date, v_now),
    payment_method = p_payment_method,
    transaction_ref = COALESCE(NULLIF(TRIM(p_transaction_ref), ''), v_payment.transaction_ref),
    receipt_number = COALESCE(v_payment.receipt_number, v_receipt_no),
    updated_at = v_now
  WHERE id = p_rent_payment_id;

  -- Log Activity
  INSERT INTO public.activity_logs (user_id, tenancy_id, action, details)
  VALUES (
    v_caller,
    v_payment.tenancy_id,
    'Rent Payment Recorded',
    jsonb_build_object(
      'amount', p_amount,
      'total_paid', v_new_total_paid,
      'billing_period', v_payment.billing_period,
      'receipt_number', v_receipt_no,
      'payment_method', p_payment_method
    )
  );

  -- Notify other party
  IF v_caller = v_tenancy.landlord_id THEN
    INSERT INTO public.notifications (user_id, title, message, notification_type)
    VALUES (
      v_tenancy.tenant_id,
      'Payment Recorded by Landlord',
      'Your landlord recorded a payment of ₹' || p_amount || ' for ' || v_payment.billing_period || ' (Receipt: ' || v_receipt_no || ').',
      'payment_received'
    );
  ELSE
    INSERT INTO public.notifications (user_id, title, message, notification_type)
    VALUES (
      v_tenancy.landlord_id,
      'Tenant Submitted Payment Record',
      'Tenant submitted a payment record of ₹' || p_amount || ' for ' || v_payment.billing_period || ' (Receipt: ' || v_receipt_no || ').',
      'payment_received'
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'transaction_id', v_txn_id,
    'receipt_number', v_receipt_no,
    'new_status', v_new_status,
    'total_paid', v_new_total_paid,
    'outstanding_balance', GREATEST(0, v_payment.amount_due - v_new_total_paid)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_rent_payment_transaction(UUID, NUMERIC, TEXT, TEXT, TEXT, TIMESTAMPTZ) TO authenticated;

-- 9. Stored Procedure: reverse_rent_payment_transaction
CREATE OR REPLACE FUNCTION public.reverse_rent_payment_transaction(
  p_transaction_id UUID,
  p_reversal_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_txn RECORD;
  v_tenancy RECORD;
  v_payment RECORD;
  v_new_total_paid NUMERIC;
  v_new_status TEXT;
  v_now TIMESTAMPTZ := now();
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF TRIM(COALESCE(p_reversal_reason, '')) = '' THEN
    RAISE EXCEPTION 'A valid reason is required for payment reversal';
  END IF;

  SELECT * INTO v_txn
  FROM public.rent_payment_transactions
  WHERE id = p_transaction_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment transaction record not found';
  END IF;

  IF v_txn.is_reversal THEN
    RAISE EXCEPTION 'This transaction has already been reversed';
  END IF;

  SELECT * INTO v_tenancy
  FROM public.tenancies
  WHERE id = v_txn.tenancy_id;

  IF v_caller <> v_tenancy.landlord_id THEN
    RAISE EXCEPTION 'Only the authorized landlord can reverse payment entries';
  END IF;

  -- Mark reversed
  UPDATE public.rent_payment_transactions
  SET 
    is_reversal = true,
    reversal_reason = p_reversal_reason,
    reversed_at = v_now,
    reversed_by = v_caller
  WHERE id = p_transaction_id;

  -- Recalculate remaining payments
  SELECT COALESCE(SUM(amount), 0) INTO v_new_total_paid
  FROM public.rent_payment_transactions
  WHERE rent_payment_id = v_txn.rent_payment_id AND is_reversal = false;

  SELECT * INTO v_payment
  FROM public.rent_payments
  WHERE id = v_txn.rent_payment_id;

  v_new_status := public.derive_payment_status(v_payment.amount_due, v_new_total_paid, v_payment.due_date);

  UPDATE public.rent_payments
  SET
    amount_paid = v_new_total_paid,
    status = v_new_status,
    updated_at = v_now
  WHERE id = v_txn.rent_payment_id;

  -- Activity Log
  INSERT INTO public.activity_logs (user_id, tenancy_id, action, details)
  VALUES (
    v_caller,
    v_txn.tenancy_id,
    'Payment Transaction Reversed',
    jsonb_build_object(
      'transaction_id', p_transaction_id,
      'receipt_number', v_txn.receipt_number,
      'reversed_amount', v_txn.amount,
      'reason', p_reversal_reason
    )
  );

  -- Notify Tenant
  INSERT INTO public.notifications (user_id, title, message, notification_type)
  VALUES (
    v_tenancy.tenant_id,
    'Payment Record Reversed by Landlord',
    'A recorded payment of ₹' || v_txn.amount || ' (Receipt: ' || v_txn.receipt_number || ') was reversed: ' || p_reversal_reason,
    'general'
  );

  RETURN jsonb_build_object(
    'success', true,
    'reversed_transaction_id', p_transaction_id,
    'new_status', v_new_status,
    'total_paid', v_new_total_paid
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.reverse_rent_payment_transaction(UUID, TEXT) TO authenticated;

-- 10. Stored Procedure: record_utility_payment_transaction
CREATE OR REPLACE FUNCTION public.record_utility_payment_transaction(
  p_utility_bill_id UUID,
  p_amount NUMERIC,
  p_payment_method TEXT,
  p_transaction_ref TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_payment_date TIMESTAMPTZ DEFAULT now()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_bill RECORD;
  v_tenancy RECORD;
  v_new_total_paid NUMERIC;
  v_new_status TEXT;
  v_receipt_no TEXT;
  v_txn_id UUID;
  v_now TIMESTAMPTZ := now();
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero';
  END IF;

  SELECT * INTO v_bill 
  FROM public.utility_bills 
  WHERE id = p_utility_bill_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Utility bill not found';
  END IF;

  SELECT * INTO v_tenancy 
  FROM public.tenancies 
  WHERE id = v_bill.tenancy_id;

  IF v_caller <> v_tenancy.landlord_id AND v_caller <> v_tenancy.tenant_id THEN
    RAISE EXCEPTION 'Unauthorized to record payments for this tenancy';
  END IF;

  v_receipt_no := 'RSH-UTL-' || UPPER(SUBSTRING(gen_random_uuid()::TEXT FROM 1 FOR 8));

  INSERT INTO public.utility_payment_transactions (
    utility_bill_id,
    tenancy_id,
    amount,
    payment_method,
    payment_date,
    transaction_ref,
    receipt_number,
    recorded_by,
    notes,
    created_at
  )
  VALUES (
    p_utility_bill_id,
    v_bill.tenancy_id,
    p_amount,
    p_payment_method,
    COALESCE(p_payment_date, v_now),
    COALESCE(NULLIF(TRIM(p_transaction_ref), ''), 'MANUAL-UTILITY-ENTRY'),
    v_receipt_no,
    v_caller,
    p_notes,
    v_now
  )
  RETURNING id INTO v_txn_id;

  SELECT COALESCE(SUM(amount), 0) INTO v_new_total_paid
  FROM public.utility_payment_transactions
  WHERE utility_bill_id = p_utility_bill_id AND is_reversal = false;

  v_new_status := public.derive_payment_status(v_bill.amount, v_new_total_paid, v_bill.due_date);

  UPDATE public.utility_bills
  SET
    amount_paid = v_new_total_paid,
    status = v_new_status,
    payment_date = COALESCE(p_payment_date, v_now),
    payment_ref = COALESCE(NULLIF(TRIM(p_transaction_ref), ''), v_receipt_no),
    updated_at = v_now
  WHERE id = p_utility_bill_id;

  INSERT INTO public.activity_logs (user_id, tenancy_id, action, details)
  VALUES (
    v_caller,
    v_bill.tenancy_id,
    'Utility Bill Payment Recorded',
    jsonb_build_object(
      'amount', p_amount,
      'utility_type', v_bill.utility_type,
      'billing_period', v_bill.billing_period,
      'receipt', v_receipt_no
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'transaction_id', v_txn_id,
    'receipt_number', v_receipt_no,
    'new_status', v_new_status,
    'total_paid', v_new_total_paid,
    'outstanding_balance', GREATEST(0, v_bill.amount - v_new_total_paid)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_utility_payment_transaction(UUID, NUMERIC, TEXT, TEXT, TEXT, TIMESTAMPTZ) TO authenticated;

-- 11. Stored Procedure: record_security_deposit_deduction
CREATE OR REPLACE FUNCTION public.record_security_deposit_deduction(
  p_security_deposit_id UUID,
  p_amount NUMERIC,
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_deposit RECORD;
  v_tenancy RECORD;
  v_available NUMERIC;
  v_new_deductions NUMERIC;
  v_new_status TEXT;
  v_now TIMESTAMPTZ := now();
  v_item JSONB;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Deduction amount must be greater than zero';
  END IF;

  IF TRIM(COALESCE(p_reason, '')) = '' THEN
    RAISE EXCEPTION 'A documented deduction reason is required';
  END IF;

  SELECT * INTO v_deposit
  FROM public.security_deposits
  WHERE id = p_security_deposit_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Security deposit record not found';
  END IF;

  SELECT * INTO v_tenancy
  FROM public.tenancies
  WHERE id = v_deposit.tenancy_id;

  IF v_caller <> v_tenancy.landlord_id THEN
    RAISE EXCEPTION 'Only the authorized landlord can record deductions';
  END IF;

  v_available := v_deposit.deposit_amount - v_deposit.deductions_amount - v_deposit.amount_returned;
  IF p_amount > v_available THEN
    RAISE EXCEPTION 'Deduction of ₹% exceeds available deposit balance of ₹%', p_amount, v_available;
  END IF;

  v_new_deductions := v_deposit.deductions_amount + p_amount;

  IF (v_new_deductions + v_deposit.amount_returned) >= v_deposit.deposit_amount THEN
    v_new_status := 'fully_refunded';
  ELSIF (v_new_deductions + v_deposit.amount_returned) > 0 THEN
    v_new_status := 'partially_returned';
  ELSE
    v_new_status := 'held';
  END IF;

  v_item := jsonb_build_object(
    'amount', p_amount,
    'reason', p_reason,
    'date', CURRENT_DATE::TEXT,
    'recorded_by', v_caller
  );

  INSERT INTO public.security_deposit_transactions (
    security_deposit_id,
    tenancy_id,
    transaction_type,
    amount,
    reason,
    recorded_by,
    created_at
  )
  VALUES (
    p_security_deposit_id,
    v_deposit.tenancy_id,
    'deduction',
    p_amount,
    p_reason,
    v_caller,
    v_now
  );

  UPDATE public.security_deposits
  SET
    deductions_amount = v_new_deductions,
    deduction_records = COALESCE(deduction_records, '[]'::jsonb) || jsonb_build_array(v_item),
    status = v_new_status,
    updated_at = v_now
  WHERE id = p_security_deposit_id;

  INSERT INTO public.activity_logs (user_id, tenancy_id, action, details)
  VALUES (
    v_caller,
    v_deposit.tenancy_id,
    'Security Deposit Deduction Recorded',
    jsonb_build_object(
      'deduction_amount', p_amount,
      'reason', p_reason,
      'remaining_balance', v_available - p_amount
    )
  );

  INSERT INTO public.notifications (user_id, title, message, notification_type)
  VALUES (
    v_tenancy.tenant_id,
    'Security Deposit Deduction Noted',
    'A deduction of ₹' || p_amount || ' was recorded against your deposit: ' || p_reason,
    'general'
  );

  RETURN jsonb_build_object(
    'success', true,
    'deduction_amount', p_amount,
    'remaining_balance', v_available - p_amount,
    'status', v_new_status
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_security_deposit_deduction(UUID, NUMERIC, TEXT) TO authenticated;

-- 12. Stored Procedure: record_security_deposit_refund
CREATE OR REPLACE FUNCTION public.record_security_deposit_refund(
  p_security_deposit_id UUID,
  p_amount NUMERIC,
  p_payment_method TEXT,
  p_transaction_ref TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_deposit RECORD;
  v_tenancy RECORD;
  v_available NUMERIC;
  v_new_refund NUMERIC;
  v_new_status TEXT;
  v_now TIMESTAMPTZ := now();
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Refund amount must be greater than zero';
  END IF;

  SELECT * INTO v_deposit
  FROM public.security_deposits
  WHERE id = p_security_deposit_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Security deposit record not found';
  END IF;

  SELECT * INTO v_tenancy
  FROM public.tenancies
  WHERE id = v_deposit.tenancy_id;

  IF v_caller <> v_tenancy.landlord_id THEN
    RAISE EXCEPTION 'Only the authorized landlord can record deposit refunds';
  END IF;

  v_available := v_deposit.deposit_amount - v_deposit.deductions_amount - v_deposit.amount_returned;
  IF p_amount > v_available THEN
    RAISE EXCEPTION 'Refund of ₹% exceeds remaining deposit balance of ₹%', p_amount, v_available;
  END IF;

  v_new_refund := v_deposit.amount_returned + p_amount;

  IF (v_new_refund + v_deposit.deductions_amount) >= v_deposit.deposit_amount THEN
    v_new_status := 'fully_refunded';
  ELSIF (v_new_refund + v_deposit.deductions_amount) > 0 THEN
    v_new_status := 'partially_returned';
  ELSE
    v_new_status := 'held';
  END IF;

  INSERT INTO public.security_deposit_transactions (
    security_deposit_id,
    tenancy_id,
    transaction_type,
    amount,
    reason,
    payment_method,
    transaction_ref,
    recorded_by,
    created_at
  )
  VALUES (
    p_security_deposit_id,
    v_deposit.tenancy_id,
    'refund',
    p_amount,
    COALESCE(p_notes, 'Security deposit refund disbursement'),
    p_payment_method,
    p_transaction_ref,
    v_caller,
    v_now
  );

  UPDATE public.security_deposits
  SET
    amount_returned = v_new_refund,
    status = v_new_status,
    updated_at = v_now
  WHERE id = p_security_deposit_id;

  INSERT INTO public.activity_logs (user_id, tenancy_id, action, details)
  VALUES (
    v_caller,
    v_deposit.tenancy_id,
    'Security Deposit Refund Recorded',
    jsonb_build_object(
      'refund_amount', p_amount,
      'payment_method', p_payment_method,
      'remaining_balance', v_available - p_amount
    )
  );

  INSERT INTO public.notifications (user_id, title, message, notification_type)
  VALUES (
    v_tenancy.tenant_id,
    'Security Deposit Refund Disbursed',
    'A security deposit refund of ₹' || p_amount || ' has been recorded via ' || p_payment_method || '.',
    'payment_received'
  );

  RETURN jsonb_build_object(
    'success', true,
    'refund_amount', p_amount,
    'remaining_balance', v_available - p_amount,
    'status', v_new_status
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_security_deposit_refund(UUID, NUMERIC, TEXT, TEXT, TEXT) TO authenticated;
