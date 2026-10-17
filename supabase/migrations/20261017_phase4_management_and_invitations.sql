-- ====================================================================
-- RentShield Phase 4: Property, Unit, Tenant & Tenancy Management
-- Migration: 20261017_phase4_management_and_invitations.sql
-- ====================================================================

-- 1. Extend properties table with is_archived column
ALTER TABLE public.properties 
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_properties_landlord_archived 
  ON public.properties(landlord_id, is_archived);

-- 2. Ensure property_units table has all required columns and constraints
CREATE TABLE IF NOT EXISTS public.property_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  unit_number TEXT NOT NULL,
  bedrooms INT NOT NULL DEFAULT 1 CHECK (bedrooms >= 0),
  bathrooms INT NOT NULL DEFAULT 1 CHECK (bathrooms >= 0),
  monthly_rent NUMERIC(10, 2) NOT NULL CHECK (monthly_rent >= 0),
  occupancy_status TEXT NOT NULL DEFAULT 'vacant' CHECK (occupancy_status IN ('vacant', 'occupied', 'maintenance')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(property_id, unit_number)
);

CREATE INDEX IF NOT EXISTS idx_property_units_property ON public.property_units(property_id);
CREATE INDEX IF NOT EXISTS idx_property_units_status ON public.property_units(occupancy_status);

-- 3. Prevent conflicting active tenancies for the same unit
CREATE UNIQUE INDEX IF NOT EXISTS idx_active_unit_tenancy 
  ON public.tenancies (property_unit_id) 
  WHERE status = 'active' AND property_unit_id IS NOT NULL;

-- 4. Tenancy Invitations Table (Secure Token-Based Onboarding)
CREATE TABLE IF NOT EXISTS public.tenancy_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  property_unit_id UUID REFERENCES public.property_units(id) ON DELETE SET NULL,
  tenant_email TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  token_hash TEXT,
  rent_amount NUMERIC(10, 2) NOT NULL CHECK (rent_amount > 0),
  security_deposit NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (security_deposit >= 0),
  due_day_of_month INT NOT NULL DEFAULT 5 CHECK (due_day_of_month BETWEEN 1 AND 28),
  start_date DATE NOT NULL,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at TIMESTAMPTZ,
  accepted_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_tenancy_invitations_token ON public.tenancy_invitations(token);
CREATE INDEX IF NOT EXISTS idx_tenancy_invitations_landlord ON public.tenancy_invitations(landlord_id);
CREATE INDEX IF NOT EXISTS idx_tenancy_invitations_email ON public.tenancy_invitations(tenant_email);
CREATE INDEX IF NOT EXISTS idx_tenancy_invitations_status ON public.tenancy_invitations(status);

-- 5. Row Level Security for tenancy_invitations
ALTER TABLE public.tenancy_invitations ENABLE ROW LEVEL SECURITY;

-- Landlords can view, insert, update their own invitations
DROP POLICY IF EXISTS "Landlords manage their invitations" ON public.tenancy_invitations;
CREATE POLICY "Landlords manage their invitations"
  ON public.tenancy_invitations FOR ALL
  USING (auth.uid() = landlord_id)
  WITH CHECK (auth.uid() = landlord_id);

-- Anyone (including prospective tenants) can view pending unexpired invitations by matching token
DROP POLICY IF EXISTS "View pending invitation by token" ON public.tenancy_invitations;
CREATE POLICY "View pending invitation by token"
  ON public.tenancy_invitations FOR SELECT
  USING (status = 'pending' AND expires_at > now());

-- 6. Stored Procedure: accept_tenancy_invitation
CREATE OR REPLACE FUNCTION public.accept_tenancy_invitation(token_input TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tenant_id UUID;
  v_inv RECORD;
  v_tenancy_id UUID;
  v_existing_active_count INT;
  v_now TIMESTAMPTZ := now();
  v_due_date DATE;
  v_billing_period TEXT;
  v_month_name TEXT;
  v_month_names TEXT[] := ARRAY['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
BEGIN
  v_tenant_id := auth.uid();
  IF v_tenant_id IS NULL THEN
    RAISE EXCEPTION 'You must be logged in to accept an invitation';
  END IF;

  -- 1. Look up invitation
  SELECT * INTO v_inv
  FROM public.tenancy_invitations
  WHERE token = token_input
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid invitation token';
  END IF;

  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'This invitation is no longer active (status: %)', v_inv.status;
  END IF;

  IF v_inv.expires_at <= v_now THEN
    UPDATE public.tenancy_invitations SET status = 'expired', updated_at = v_now WHERE id = v_inv.id;
    RAISE EXCEPTION 'This invitation has expired';
  END IF;

  -- 2. Verify unit is not occupied by another active tenancy
  IF v_inv.property_unit_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_existing_active_count
    FROM public.tenancies
    WHERE property_unit_id = v_inv.property_unit_id AND status = 'active';

    IF v_existing_active_count > 0 THEN
      RAISE EXCEPTION 'This unit is already leased under an active tenancy contract';
    END IF;
  END IF;

  -- 3. Create the active tenancy
  INSERT INTO public.tenancies (
    property_id,
    property_unit_id,
    tenant_id,
    landlord_id,
    rent_amount,
    start_date,
    end_date,
    due_day_of_month,
    status,
    created_at,
    updated_at
  )
  VALUES (
    v_inv.property_id,
    v_inv.property_unit_id,
    v_tenant_id,
    v_inv.landlord_id,
    v_inv.rent_amount,
    v_inv.start_date,
    v_inv.end_date,
    v_inv.due_day_of_month,
    'active',
    v_now,
    v_now
  )
  RETURNING id INTO v_tenancy_id;

  -- 4. Mark unit as occupied
  IF v_inv.property_unit_id IS NOT NULL THEN
    UPDATE public.property_units
    SET occupancy_status = 'occupied', updated_at = v_now
    WHERE id = v_inv.property_unit_id;
  END IF;

  -- 5. Create Security Deposit record if deposit specified
  IF v_inv.security_deposit > 0 THEN
    INSERT INTO public.security_deposits (
      tenancy_id,
      deposit_amount,
      amount_returned,
      deductions_amount,
      status,
      created_at,
      updated_at
    )
    VALUES (
      v_tenancy_id,
      v_inv.security_deposit,
      0,
      0,
      'held',
      v_now,
      v_now
    )
    ON CONFLICT (tenancy_id) DO NOTHING;
  END IF;

  -- 6. Generate initial current month rent invoice
  v_month_name := v_month_names[EXTRACT(MONTH FROM v_now)::INT];
  v_billing_period := v_month_name || ' ' || EXTRACT(YEAR FROM v_now)::TEXT;
  v_due_date := (EXTRACT(YEAR FROM v_now)::TEXT || '-' || 
                 LPAD(EXTRACT(MONTH FROM v_now)::TEXT, 2, '0') || '-' || 
                 LPAD(v_inv.due_day_of_month::TEXT, 2, '0'))::DATE;

  INSERT INTO public.rent_payments (
    tenancy_id,
    billing_period,
    amount_due,
    amount_paid,
    due_date,
    status,
    receipt_number,
    notes,
    created_at,
    updated_at
  )
  VALUES (
    v_tenancy_id,
    v_billing_period,
    v_inv.rent_amount,
    0,
    v_due_date,
    'pending',
    'INV-' || SUBSTRING(EXTRACT(EPOCH FROM v_now)::TEXT FROM 6 FOR 6),
    'Initial monthly rent obligation',
    v_now,
    v_now
  );

  -- 7. Mark invitation as accepted
  UPDATE public.tenancy_invitations
  SET 
    status = 'accepted',
    accepted_at = v_now,
    accepted_by = v_tenant_id,
    updated_at = v_now
  WHERE id = v_inv.id;

  -- 8. Notifications
  INSERT INTO public.notifications (user_id, title, message, notification_type)
  VALUES 
  (
    v_tenant_id,
    'Tenancy Agreement Activated',
    'Your tenancy agreement has been activated. Welcome to your new home!',
    'general'
  ),
  (
    v_inv.landlord_id,
    'Tenant Accepted Invitation',
    'Tenant ' || v_inv.tenant_email || ' has accepted the lease invitation and the tenancy is now active.',
    'general'
  );

  -- 9. Activity Logs
  INSERT INTO public.activity_logs (user_id, tenancy_id, action, details)
  VALUES
  (
    v_tenant_id,
    v_tenancy_id,
    'Tenancy Invitation Accepted',
    jsonb_build_object('property_id', v_inv.property_id, 'rent', v_inv.rent_amount)
  ),
  (
    v_inv.landlord_id,
    v_tenancy_id,
    'Tenancy Activated via Invitation',
    jsonb_build_object('tenant_email', v_inv.tenant_email, 'tenancy_id', v_tenancy_id)
  );

  RETURN jsonb_build_object(
    'success', true,
    'tenancy_id', v_tenancy_id,
    'message', 'Tenancy activated successfully'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_tenancy_invitation(TEXT) TO authenticated;
