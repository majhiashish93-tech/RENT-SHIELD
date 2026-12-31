-- ====================================================================
-- RentShield Complete Unified Database Schema (Phases 1, 2 & 3)
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/norklhadtpncrganegwv/sql/new
-- ====================================================================

-- 1. Create profiles table linked to auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('tenant', 'landlord')),
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. Enable Row Level Security (RLS) on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies for public.profiles
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 4. Function and Trigger to protect against role tampering
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role <> OLD.role THEN
    RAISE EXCEPTION 'Role elevation or modification is prohibited';
  END IF;
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS tr_protect_profile_role ON public.profiles;
CREATE TRIGGER tr_protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_role();

-- 5. Automatic Profile Creation Trigger on auth.users (Signup)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  assigned_role TEXT;
  user_name TEXT;
BEGIN
  assigned_role := COALESCE(NEW.raw_user_meta_data->>'role', 'tenant');
  IF assigned_role NOT IN ('tenant', 'landlord') THEN
    assigned_role := 'tenant';
  END IF;

  user_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    split_part(NEW.email, '@', 1)
  );

  INSERT INTO public.profiles (id, full_name, email, role, created_at, updated_at)
  VALUES (
    NEW.id,
    user_name,
    NEW.email,
    assigned_role,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE
  SET 
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ====================================================================
-- PHASE 3: TENANT SCHEMA & RELATIONAL CONTRACT TABLES
-- ====================================================================

-- 6. Properties Table (Owned by Landlords)
CREATE TABLE IF NOT EXISTS public.properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  unit_number TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Bengaluru',
  state TEXT NOT NULL DEFAULT 'Karnataka',
  pincode TEXT NOT NULL DEFAULT '560038',
  property_type TEXT NOT NULL DEFAULT '2BHK' CHECK (property_type IN ('1BHK', '2BHK', '3BHK', '4BHK+', 'Studio', 'Villa', 'Commercial')),
  monthly_rent NUMERIC(10, 2) NOT NULL CHECK (monthly_rent >= 0),
  security_deposit NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (security_deposit >= 0),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6b. Property Units Table (Units within a property/building)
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

-- 7. Tenancies Table (Tenant-Property Contract Relationship)
CREATE TABLE IF NOT EXISTS public.tenancies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  property_unit_id UUID REFERENCES public.property_units(id) ON DELETE SET NULL,
  tenant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  landlord_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rent_amount NUMERIC(10, 2) NOT NULL CHECK (rent_amount > 0),
  start_date DATE NOT NULL,
  end_date DATE,
  due_day_of_month INT NOT NULL DEFAULT 1 CHECK (due_day_of_month BETWEEN 1 AND 28),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'expired', 'terminated')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(property_id, tenant_id, status)
);

-- 8. Rent Payments Table
CREATE TABLE IF NOT EXISTS public.rent_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  billing_period TEXT NOT NULL,
  amount_due NUMERIC(10, 2) NOT NULL CHECK (amount_due >= 0),
  amount_paid NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  due_date DATE NOT NULL,
  payment_date TIMESTAMPTZ,
  payment_method TEXT CHECK (payment_method IN ('UPI', 'NetBanking', 'Credit/Debit Card', 'Cash', 'Cheque', 'Split UPI Settlement')),
  transaction_ref TEXT,
  receipt_number TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('paid', 'pending', 'overdue', 'partially_paid')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. Utility Bills Table
CREATE TABLE IF NOT EXISTS public.utility_bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  utility_type TEXT NOT NULL CHECK (utility_type IN ('electricity', 'water', 'maintenance', 'piped_gas', 'internet', 'other')),
  provider_name TEXT,
  billing_period TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('paid', 'pending', 'overdue')),
  payment_date TIMESTAMPTZ,
  payment_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Security Deposits Table
CREATE TABLE IF NOT EXISTS public.security_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE UNIQUE,
  deposit_amount NUMERIC(10, 2) NOT NULL CHECK (deposit_amount >= 0),
  amount_returned NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (amount_returned >= 0),
  deductions_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (deductions_amount >= 0),
  deduction_records JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'partially_returned', 'fully_refunded', 'disputed')),
  bank_guarantee_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. Rental Documents Table
CREATE TABLE IF NOT EXISTS public.rental_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  document_type TEXT NOT NULL CHECK (document_type IN ('lease_agreement', 'rent_receipt', 'id_verification', 'move_in_inspection', 'utility_bill', 'other')),
  storage_path TEXT NOT NULL,
  file_size TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  upload_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. Maintenance Tickets (Complaints) Table
CREATE TABLE IF NOT EXISTS public.maintenance_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  ticket_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN ('Plumbing', 'Electrical', 'Appliance', 'HVAC', 'Structural', 'General')),
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  status TEXT NOT NULL DEFAULT 'Reported' CHECK (status IN ('Reported', 'In Progress', 'Resolved')),
  reported_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  estimated_resolution TEXT,
  photos_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 13. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  notification_type TEXT NOT NULL DEFAULT 'general' CHECK (notification_type IN ('rent_due', 'payment_received', 'maintenance_update', 'document_uploaded', 'general')),
  read_status BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. Activity Logs Table
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tenancy_id UUID REFERENCES public.tenancies(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ====================================================================
-- PERFORMANCE INDEXES
-- ====================================================================
CREATE INDEX IF NOT EXISTS idx_properties_landlord ON public.properties(landlord_id);
CREATE INDEX IF NOT EXISTS idx_property_units_property ON public.property_units(property_id);
CREATE INDEX IF NOT EXISTS idx_property_units_status ON public.property_units(occupancy_status);
CREATE INDEX IF NOT EXISTS idx_tenancies_tenant ON public.tenancies(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenancies_landlord ON public.tenancies(landlord_id);
CREATE INDEX IF NOT EXISTS idx_tenancies_property ON public.tenancies(property_id);
CREATE INDEX IF NOT EXISTS idx_tenancies_property_unit ON public.tenancies(property_unit_id);
CREATE INDEX IF NOT EXISTS idx_rent_payments_tenancy ON public.rent_payments(tenancy_id);
CREATE INDEX IF NOT EXISTS idx_utility_bills_tenancy ON public.utility_bills(tenancy_id);
CREATE INDEX IF NOT EXISTS idx_documents_tenancy ON public.rental_documents(tenancy_id);
CREATE INDEX IF NOT EXISTS idx_tickets_tenancy ON public.maintenance_tickets(tenancy_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user ON public.activity_logs(user_id);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES FOR ALL TABLES
-- ====================================================================
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rent_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.utility_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Properties
DROP POLICY IF EXISTS "Landlords manage their properties" ON public.properties;
CREATE POLICY "Landlords manage their properties"
  ON public.properties FOR ALL
  USING (auth.uid() = landlord_id)
  WITH CHECK (auth.uid() = landlord_id);

DROP POLICY IF EXISTS "Tenants view their leased property" ON public.properties;
CREATE POLICY "Tenants view their leased property"
  ON public.properties FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.property_id = public.properties.id 
      AND t.tenant_id = auth.uid()
    )
  );

-- Property Units
DROP POLICY IF EXISTS "Landlords manage their property units" ON public.property_units;
CREATE POLICY "Landlords manage their property units"
  ON public.property_units FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = public.property_units.property_id
      AND p.landlord_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = public.property_units.property_id
      AND p.landlord_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Tenants view their leased unit" ON public.property_units;
CREATE POLICY "Tenants view their leased unit"
  ON public.property_units FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.property_unit_id = public.property_units.id 
      AND t.tenant_id = auth.uid()
    )
  );

-- Tenancies
DROP POLICY IF EXISTS "Parties view their tenancy" ON public.tenancies;
CREATE POLICY "Parties view their tenancy"
  ON public.tenancies FOR SELECT
  USING (auth.uid() = tenant_id OR auth.uid() = landlord_id);

DROP POLICY IF EXISTS "Landlords insert tenancies" ON public.tenancies;
CREATE POLICY "Landlords insert tenancies"
  ON public.tenancies FOR INSERT
  WITH CHECK (auth.uid() = landlord_id);

DROP POLICY IF EXISTS "Tenants create self-tenancy in demo/onboarding" ON public.tenancies;
CREATE POLICY "Tenants create self-tenancy in demo/onboarding"
  ON public.tenancies FOR INSERT
  WITH CHECK (auth.uid() = tenant_id);

DROP POLICY IF EXISTS "Parties update their tenancy" ON public.tenancies;
CREATE POLICY "Parties update their tenancy"
  ON public.tenancies FOR UPDATE
  USING (auth.uid() = tenant_id OR auth.uid() = landlord_id);

-- Rent Payments
DROP POLICY IF EXISTS "Tenancy parties view rent payments" ON public.rent_payments;
CREATE POLICY "Tenancy parties view rent payments"
  ON public.rent_payments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.rent_payments.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties insert rent payments" ON public.rent_payments;
CREATE POLICY "Tenancy parties insert rent payments"
  ON public.rent_payments FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.rent_payments.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties update rent payments" ON public.rent_payments;
CREATE POLICY "Tenancy parties update rent payments"
  ON public.rent_payments FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.rent_payments.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

-- Utility Bills
DROP POLICY IF EXISTS "Tenancy parties view utility bills" ON public.utility_bills;
CREATE POLICY "Tenancy parties view utility bills"
  ON public.utility_bills FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.utility_bills.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties insert utility bills" ON public.utility_bills;
CREATE POLICY "Tenancy parties insert utility bills"
  ON public.utility_bills FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.utility_bills.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties update utility bills" ON public.utility_bills;
CREATE POLICY "Tenancy parties update utility bills"
  ON public.utility_bills FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.utility_bills.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

-- Security Deposits
DROP POLICY IF EXISTS "Tenancy parties view security deposits" ON public.security_deposits;
CREATE POLICY "Tenancy parties view security deposits"
  ON public.security_deposits FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.security_deposits.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties manage security deposits" ON public.security_deposits;
CREATE POLICY "Tenancy parties manage security deposits"
  ON public.security_deposits FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.security_deposits.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

-- Rental Documents
DROP POLICY IF EXISTS "Tenancy parties view documents" ON public.rental_documents;
CREATE POLICY "Tenancy parties view documents"
  ON public.rental_documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.rental_documents.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties insert documents" ON public.rental_documents;
CREATE POLICY "Tenancy parties insert documents"
  ON public.rental_documents FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.rental_documents.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

-- Maintenance Tickets
DROP POLICY IF EXISTS "Tenancy parties view maintenance tickets" ON public.maintenance_tickets;
CREATE POLICY "Tenancy parties view maintenance tickets"
  ON public.maintenance_tickets FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.maintenance_tickets.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties insert maintenance tickets" ON public.maintenance_tickets;
CREATE POLICY "Tenancy parties insert maintenance tickets"
  ON public.maintenance_tickets FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.maintenance_tickets.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties update maintenance tickets" ON public.maintenance_tickets;
CREATE POLICY "Landlords update maintenance tickets"
  ON public.maintenance_tickets FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.maintenance_tickets.tenancy_id 
      AND t.landlord_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.maintenance_tickets.tenancy_id 
      AND t.landlord_id = auth.uid()
    )
  );

-- Notifications
DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System/Users insert notifications" ON public.notifications;
CREATE POLICY "System/Users insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (true);

-- Activity Logs
DROP POLICY IF EXISTS "Users view own activity logs" ON public.activity_logs;
CREATE POLICY "Users view own activity logs"
  ON public.activity_logs FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own activity logs" ON public.activity_logs;
CREATE POLICY "Users insert own activity logs"
  ON public.activity_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ====================================================================
-- FUNCTION FOR 1-CLICK DEMO TENANCY SEEDING
-- ====================================================================
CREATE OR REPLACE FUNCTION public.seed_demo_tenancy_for_user(target_tenant_id UUID DEFAULT auth.uid())
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tenant_id UUID;
  v_landlord_id UUID;
  v_prop_id UUID;
  v_tenancy_id UUID;
BEGIN
  v_tenant_id := COALESCE(target_tenant_id, auth.uid());
  IF v_tenant_id IS NULL THEN
    RAISE EXCEPTION 'User not authenticated';
  END IF;

  -- 1. Check if tenancy already exists
  SELECT id INTO v_tenancy_id 
  FROM public.tenancies 
  WHERE tenant_id = v_tenant_id AND status = 'active' 
  LIMIT 1;

  IF v_tenancy_id IS NOT NULL THEN
    RETURN jsonb_build_object('success', true, 'tenancy_id', v_tenancy_id, 'message', 'Active tenancy already exists');
  END IF;

  -- 2. Find an existing Landlord profile
  SELECT id INTO v_landlord_id 
  FROM public.profiles 
  WHERE role = 'landlord' 
  LIMIT 1;

  -- 2b. If no landlord profile exists, pick any other user from auth.users or fallback to v_tenant_id
  IF v_landlord_id IS NULL THEN
    SELECT id INTO v_landlord_id 
    FROM auth.users 
    WHERE id <> v_tenant_id 
    ORDER BY created_at ASC 
    LIMIT 1;
  END IF;

  IF v_landlord_id IS NULL THEN
    v_landlord_id := v_tenant_id;
  END IF;

  -- 2c. Ensure the landlord record exists in profiles (safely without violating foreign keys)
  INSERT INTO public.profiles (id, full_name, email, role, phone, created_at, updated_at)
  VALUES (
    v_landlord_id,
    'Marcus Vance (Oakwood Properties)',
    'marcus.vance@rentshield.com',
    'landlord',
    '+91 98201 55678',
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;

  -- 3. Find or create Property for this Landlord
  SELECT id INTO v_prop_id 
  FROM public.properties 
  WHERE landlord_id = v_landlord_id 
  LIMIT 1;

  IF v_prop_id IS NULL THEN
    INSERT INTO public.properties (
      landlord_id,
      name,
      unit_number,
      address,
      city,
      state,
      pincode,
      property_type,
      monthly_rent,
      security_deposit
    )
    VALUES (
      v_landlord_id,
      'Oakwood Manor Luxury Apartments',
      'Apt 4B - 4th Floor',
      '14/2 12th Main Rd, HAL 2nd Stage, Indiranagar',
      'Bengaluru',
      'Karnataka',
      '560038',
      '2BHK',
      24500.00,
      150000.00
    )
    RETURNING id INTO v_prop_id;
  END IF;

  -- 4. Create the Tenancy contract
  INSERT INTO public.tenancies (
    property_id,
    tenant_id,
    landlord_id,
    rent_amount,
    start_date,
    end_date,
    due_day_of_month,
    status
  )
  VALUES (
    v_prop_id,
    v_tenant_id,
    v_landlord_id,
    24500.00,
    '2026-01-01',
    '2026-12-31',
    5,
    'active'
  )
  RETURNING id INTO v_tenancy_id;

  -- 5. Create Sample Rent Payments
  INSERT INTO public.rent_payments (
    tenancy_id,
    billing_period,
    amount_due,
    amount_paid,
    due_date,
    payment_date,
    payment_method,
    transaction_ref,
    receipt_number,
    status,
    notes
  )
  VALUES 
  (
    v_tenancy_id,
    'October 2026',
    24500.00,
    24500.00,
    '2026-10-05',
    NOW() - INTERVAL '10 days',
    'UPI',
    'UPI-98421039824',
    'RSH-INR-2026-10-01',
    'paid',
    'Timely payment via PhonePe AutoPay'
  ),
  (
    v_tenancy_id,
    'November 2026',
    24500.00,
    0.00,
    '2026-11-05',
    NULL,
    NULL,
    NULL,
    NULL,
    'pending',
    'Upcoming billing cycle'
  );

  -- 6. Create Sample Utility Bills
  INSERT INTO public.utility_bills (
    tenancy_id,
    utility_type,
    provider_name,
    billing_period,
    amount,
    due_date,
    status,
    payment_date,
    payment_ref
  )
  VALUES
  (
    v_tenancy_id,
    'electricity',
    'BESCOM Bengaluru',
    'September 2026',
    1850.00,
    CURRENT_DATE + INTERVAL '5 days',
    'pending',
    NULL,
    NULL
  ),
  (
    v_tenancy_id,
    'water',
    'BWSSB Indiranagar',
    'September 2026',
    420.00,
    CURRENT_DATE - INTERVAL '2 days',
    'paid',
    NOW() - INTERVAL '3 days',
    'BWSSB-PAY-7729'
  ),
  (
    v_tenancy_id,
    'maintenance',
    'Oakwood OA Association',
    'October 2026',
    2500.00,
    CURRENT_DATE + INTERVAL '10 days',
    'pending',
    NULL,
    NULL
  );

  -- 7. Create Sample Security Deposit
  INSERT INTO public.security_deposits (
    tenancy_id,
    deposit_amount,
    amount_returned,
    deductions_amount,
    deduction_records,
    status,
    bank_guarantee_ref
  )
  VALUES (
    v_tenancy_id,
    150000.00,
    0.00,
    0.00,
    '[]'::jsonb,
    'held',
    'HDFC-ESCROW-BLR-884129'
  )
  ON CONFLICT (tenancy_id) DO NOTHING;

  -- 8. Create Sample Rental Documents
  INSERT INTO public.rental_documents (
    tenancy_id,
    name,
    document_type,
    storage_path,
    file_size,
    is_verified
  )
  VALUES
  (
    v_tenancy_id,
    'Registered Lease Agreement (11 Months)',
    'lease_agreement',
    'documents/lease_agreement_2026.pdf',
    '3.4 MB',
    true
  ),
  (
    v_tenancy_id,
    'October 2026 Digital Rent Receipt',
    'rent_receipt',
    'documents/receipt_oct_2026.pdf',
    '412 KB',
    true
  ),
  (
    v_tenancy_id,
    'Move-in Video & Photographic Inspection',
    'move_in_inspection',
    'documents/inspection_report.pdf',
    '12.8 MB',
    true
  );

  -- 9. Create Sample Maintenance Tickets
  INSERT INTO public.maintenance_tickets (
    tenancy_id,
    ticket_number,
    title,
    description,
    category,
    priority,
    status,
    estimated_resolution,
    photos_count
  )
  VALUES
  (
    v_tenancy_id,
    'TICK-8041',
    'Master Bathroom Mixer Tap Pressure Drop',
    'Low water flow from the thermostatic mixer shower valve.',
    'Plumbing',
    'Medium',
    'In Progress',
    'Technician visit scheduled today at 4:30 PM',
    2
  ),
  (
    v_tenancy_id,
    'TICK-7910',
    'Balcony Weatherproof Power Socket Replacement',
    'Outdoor socket tripping during heavy monsoon rains.',
    'Electrical',
    'High',
    'Resolved',
    'Waterproof IP66 enclosure installed',
    1
  );

  -- 10. Create Sample Activity Logs & Notification
  INSERT INTO public.activity_logs (user_id, tenancy_id, action, details)
  VALUES
  (
    v_tenant_id,
    v_tenancy_id,
    'Tenancy Initialized & Verified',
    jsonb_build_object('property', 'Oakwood Manor Apt 4B', 'rent', 24500)
  ),
  (
    v_tenant_id,
    v_tenancy_id,
    'October Rent Paid',
    jsonb_build_object('amount', 24500, 'method', 'UPI')
  );

  INSERT INTO public.notifications (user_id, title, message, notification_type)
  VALUES (
    v_tenant_id,
    'Welcome to RentShield Hub',
    'Your tenancy for Oakwood Manor Luxury Apartments (Apt 4B - 4th Floor) is active.',
    'general'
  );

  RETURN jsonb_build_object('success', true, 'tenancy_id', v_tenancy_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.seed_demo_tenancy_for_user(UUID) TO authenticated;


-- ====================================================================
-- Phase 4: Property Archiving, Unit Constraints & Tenant Invitations
-- ====================================================================

ALTER TABLE public.properties 
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_properties_landlord_archived 
  ON public.properties(landlord_id, is_archived);

CREATE UNIQUE INDEX IF NOT EXISTS idx_active_unit_tenancy 
  ON public.tenancies (property_unit_id) 
  WHERE status = 'active' AND property_unit_id IS NOT NULL;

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

ALTER TABLE public.tenancy_invitations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Landlords manage their invitations" ON public.tenancy_invitations;
CREATE POLICY "Landlords manage their invitations"
  ON public.tenancy_invitations FOR ALL
  USING (auth.uid() = landlord_id)
  WITH CHECK (auth.uid() = landlord_id);

DROP POLICY IF EXISTS "View pending invitation by token" ON public.tenancy_invitations;
CREATE POLICY "View pending invitation by token"
  ON public.tenancy_invitations FOR SELECT
  USING (status = 'pending' AND expires_at > now());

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

  IF v_inv.property_unit_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_existing_active_count
    FROM public.tenancies
    WHERE property_unit_id = v_inv.property_unit_id AND status = 'active';

    IF v_existing_active_count > 0 THEN
      RAISE EXCEPTION 'This unit is already leased under an active tenancy contract';
    END IF;
  END IF;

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

  IF v_inv.property_unit_id IS NOT NULL THEN
    UPDATE public.property_units
    SET occupancy_status = 'occupied', updated_at = v_now
    WHERE id = v_inv.property_unit_id;
  END IF;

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

  UPDATE public.tenancy_invitations
  SET 
    status = 'accepted',
    accepted_at = v_now,
    accepted_by = v_tenant_id,
    updated_at = v_now
  WHERE id = v_inv.id;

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


-- ====================================================================
-- PHASE 5: REAL RENT, UTILITY BILL & SECURITY DEPOSIT MANAGEMENT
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

-- 3. Rent Payment Transactions Table
CREATE TABLE IF NOT EXISTS public.rent_payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rent_payment_id UUID NOT NULL REFERENCES public.rent_payments(id) ON DELETE CASCADE,
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('UPI', 'NetBanking', 'Credit/Debit Card', 'Cash', 'Cheque', 'Split UPI Settlement')),
  payment_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  transaction_ref TEXT,
  receipt_number TEXT UNIQUE NOT NULL,
  recorded_by UUID NOT NULL REFERENCES auth.users(id),
  notes TEXT,
  is_reversal BOOLEAN NOT NULL DEFAULT false,
  reversal_reason TEXT,
  reversed_at TIMESTAMPTZ,
  reversed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_rpt_rent_payment ON public.rent_payment_transactions(rent_payment_id);
CREATE INDEX IF NOT EXISTS idx_rpt_tenancy ON public.rent_payment_transactions(tenancy_id);
CREATE INDEX IF NOT EXISTS idx_rpt_receipt ON public.rent_payment_transactions(receipt_number);
CREATE INDEX IF NOT EXISTS idx_rpt_reversal ON public.rent_payment_transactions(is_reversal);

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

-- 4. Extend Utility Bills for Partial Payments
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

-- 5. Utility Payment Transactions Table
CREATE TABLE IF NOT EXISTS public.utility_payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  utility_bill_id UUID NOT NULL REFERENCES public.utility_bills(id) ON DELETE CASCADE,
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('UPI', 'NetBanking', 'Credit/Debit Card', 'Cash', 'Cheque', 'Split UPI Settlement')),
  payment_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  transaction_ref TEXT,
  receipt_number TEXT UNIQUE NOT NULL,
  recorded_by UUID NOT NULL REFERENCES auth.users(id),
  notes TEXT,
  is_reversal BOOLEAN NOT NULL DEFAULT false,
  reversal_reason TEXT,
  reversed_at TIMESTAMPTZ,
  reversed_by UUID REFERENCES auth.users(id),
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

-- 6. Security Deposit Transactions Table
CREATE TABLE IF NOT EXISTS public.security_deposit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  security_deposit_id UUID NOT NULL REFERENCES public.security_deposits(id) ON DELETE CASCADE,
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('deposit_received', 'deduction', 'refund')),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  reason TEXT,
  payment_method TEXT,
  transaction_ref TEXT,
  recorded_by UUID NOT NULL REFERENCES auth.users(id),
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

-- 7. Stored Procedure: record_rent_payment_transaction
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

  v_receipt_no := 'RSH-RCP-' || UPPER(SUBSTRING(gen_random_uuid()::TEXT FROM 1 FOR 8));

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

  SELECT COALESCE(SUM(amount), 0) INTO v_new_total_paid
  FROM public.rent_payment_transactions
  WHERE rent_payment_id = p_rent_payment_id AND is_reversal = false;

  v_new_status := public.derive_payment_status(v_payment.amount_due, v_new_total_paid, v_payment.due_date);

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

-- 8. Stored Procedure: reverse_rent_payment_transaction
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

  UPDATE public.rent_payment_transactions
  SET 
    is_reversal = true,
    reversal_reason = p_reversal_reason,
    reversed_at = v_now,
    reversed_by = v_caller
  WHERE id = p_transaction_id;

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

-- 9. Stored Procedure: record_utility_payment_transaction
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

-- 10. Stored Procedure: record_security_deposit_deduction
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

-- 11. Stored Procedure: record_security_deposit_refund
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


-- ====================================================================
-- RentShield Phase 6: Complete Real Maintenance and Complaint Management
-- ====================================================================

-- 1. Upgrade maintenance_tickets table with flexible categories and workflow statuses
ALTER TABLE public.maintenance_tickets DROP CONSTRAINT IF EXISTS maintenance_tickets_category_check;
ALTER TABLE public.maintenance_tickets ADD CONSTRAINT maintenance_tickets_category_check
  CHECK (category IN (
    'Plumbing', 'Electrical', 'Water', 'Cleaning', 'Structural Damage', 
    'Security', 'Appliance', 'HVAC', 'General', 'Other',
    'plumbing', 'electrical', 'water', 'cleaning', 'structural damage', 
    'security', 'appliance', 'hvac', 'general', 'other'
  ));

ALTER TABLE public.maintenance_tickets DROP CONSTRAINT IF EXISTS maintenance_tickets_status_check;
ALTER TABLE public.maintenance_tickets ADD CONSTRAINT maintenance_tickets_status_check
  CHECK (status IN ('Submitted', 'Reported', 'In Progress', 'Resolved', 'Reopened'));

-- Add Phase 6 columns to maintenance_tickets
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS attachment_path TEXT;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS attachment_name TEXT;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS attachment_url TEXT;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS resolution_notes TEXT;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS reopened_at TIMESTAMPTZ;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS reopened_reason TEXT;

-- 2. Dedicated Maintenance Ticket Status History Table
CREATE TABLE IF NOT EXISTS public.maintenance_ticket_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.maintenance_tickets(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_ticket_history_ticket ON public.maintenance_ticket_history(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ticket_history_created ON public.maintenance_ticket_history(created_at);

ALTER TABLE public.maintenance_ticket_history ENABLE ROW LEVEL SECURITY;

-- 3. Dedicated Maintenance Ticket Messages Table (Conversation Trail)
CREATE TABLE IF NOT EXISTS public.maintenance_ticket_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.maintenance_tickets(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('tenant', 'landlord', 'admin')),
  message TEXT NOT NULL,
  attachment_path TEXT,
  attachment_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket ON public.maintenance_ticket_messages(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ticket_messages_created ON public.maintenance_ticket_messages(created_at);

ALTER TABLE public.maintenance_ticket_messages ENABLE ROW LEVEL SECURITY;

-- 4. RLS on maintenance_ticket_history
DROP POLICY IF EXISTS "Tenancy parties view ticket history" ON public.maintenance_ticket_history;
CREATE POLICY "Tenancy parties view ticket history"
  ON public.maintenance_ticket_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.maintenance_tickets mt
      JOIN public.tenancies t ON t.id = mt.tenancy_id
      WHERE mt.id = public.maintenance_ticket_history.ticket_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties insert ticket history" ON public.maintenance_ticket_history;
CREATE POLICY "Tenancy parties insert ticket history"
  ON public.maintenance_ticket_history FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.maintenance_tickets mt
      JOIN public.tenancies t ON t.id = mt.tenancy_id
      WHERE mt.id = public.maintenance_ticket_history.ticket_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

-- 5. RLS on maintenance_ticket_messages
DROP POLICY IF EXISTS "Tenancy parties view ticket messages" ON public.maintenance_ticket_messages;
CREATE POLICY "Tenancy parties view ticket messages"
  ON public.maintenance_ticket_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.maintenance_tickets mt
      JOIN public.tenancies t ON t.id = mt.tenancy_id
      WHERE mt.id = public.maintenance_ticket_messages.ticket_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Authenticated users insert ticket messages" ON public.maintenance_ticket_messages;
CREATE POLICY "Authenticated users insert ticket messages"
  ON public.maintenance_ticket_messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM public.maintenance_tickets mt
      JOIN public.tenancies t ON t.id = mt.tenancy_id
      WHERE mt.id = public.maintenance_ticket_messages.ticket_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

-- 6. Functions / RPCs
CREATE OR REPLACE FUNCTION public.create_maintenance_complaint(
  p_tenancy_id UUID,
  p_title TEXT,
  p_description TEXT,
  p_category TEXT,
  p_priority TEXT,
  p_attachment_path TEXT DEFAULT NULL,
  p_attachment_name TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_tenancy RECORD;
  v_ticket_id UUID;
  v_ticket_num TEXT;
  v_result JSONB;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_tenancy
  FROM public.tenancies
  WHERE id = p_tenancy_id
    AND status = 'active'
    AND (tenant_id = v_caller OR landlord_id = v_caller)
  LIMIT 1;

  IF v_tenancy IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: You are not an active party to this tenancy';
  END IF;

  IF trim(COALESCE(p_title, '')) = '' THEN
    RAISE EXCEPTION 'Complaint title is required';
  END IF;
  IF trim(COALESCE(p_description, '')) = '' THEN
    RAISE EXCEPTION 'Complaint description is required';
  END IF;

  IF p_attachment_path IS NOT NULL AND p_attachment_path != '' THEN
    IF split_part(p_attachment_path, '/', 1) != p_tenancy_id::text
       AND split_part(p_attachment_path, '/', 2) != p_tenancy_id::text THEN
      RAISE EXCEPTION 'Unauthorized: Attachment path does not belong to this tenancy';
    END IF;
  END IF;

  v_ticket_num := 'CMP-' || to_char(now(), 'YYYYMM') || '-' || lpad((floor(random() * 9000 + 1000))::text, 4, '0');

  INSERT INTO public.maintenance_tickets (
    tenancy_id,
    ticket_number,
    title,
    description,
    category,
    priority,
    status,
    reported_date,
    estimated_resolution,
    photos_count,
    attachment_path,
    attachment_name,
    created_at,
    updated_at
  ) VALUES (
    p_tenancy_id,
    v_ticket_num,
    p_title,
    p_description,
    p_category,
    COALESCE(p_priority, 'Medium'),
    'Submitted',
    now(),
    'Under review by property management',
    CASE WHEN p_attachment_path IS NOT NULL THEN 1 ELSE 0 END,
    p_attachment_path,
    p_attachment_name,
    now(),
    now()
  ) RETURNING id INTO v_ticket_id;

  INSERT INTO public.maintenance_ticket_history (
    ticket_id,
    previous_status,
    new_status,
    changed_by,
    notes,
    created_at
  ) VALUES (
    v_ticket_id,
    NULL,
    'Submitted',
    v_caller,
    'Maintenance complaint registered by tenant',
    now()
  );

  IF v_tenancy.landlord_id IS NOT NULL AND v_tenancy.landlord_id != v_caller THEN
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      notification_type,
      read_status,
      created_at
    ) VALUES (
      v_tenancy.landlord_id,
      'New Maintenance Complaint Filed',
      'Tenant filed complaint #' || v_ticket_num || ': ' || p_title || ' (' || p_category || ' - ' || p_priority || ' priority)',
      'maintenance_update',
      false,
      now()
    );
  END IF;

  INSERT INTO public.activity_logs (
    user_id,
    tenancy_id,
    action,
    details,
    created_at
  ) VALUES (
    v_caller,
    p_tenancy_id,
    'Maintenance Complaint Filed',
    jsonb_build_object(
      'ticket_id', v_ticket_id,
      'ticket_number', v_ticket_num,
      'title', p_title,
      'category', p_category,
      'priority', p_priority
    ),
    now()
  );

  SELECT jsonb_build_object(
    'success', true,
    'ticket_id', v_ticket_id,
    'ticket_number', v_ticket_num
  ) INTO v_result;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_maintenance_ticket_status_v2(
  p_ticket_id UUID,
  p_new_status TEXT,
  p_resolution_notes TEXT DEFAULT NULL,
  p_priority TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_ticket RECORD;
  v_tenancy RECORD;
  v_prev_status TEXT;
  v_recipient UUID;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_ticket FROM public.maintenance_tickets WHERE id = p_ticket_id;
  IF v_ticket IS NULL THEN
    RAISE EXCEPTION 'Maintenance ticket not found';
  END IF;

  SELECT * INTO v_tenancy FROM public.tenancies WHERE id = v_ticket.tenancy_id;
  IF v_tenancy IS NULL OR (v_tenancy.landlord_id != v_caller AND v_tenancy.tenant_id != v_caller) THEN
    RAISE EXCEPTION 'Unauthorized: You are not authorized to update this complaint';
  END IF;

  IF v_caller != v_tenancy.landlord_id THEN
    RAISE EXCEPTION 'Unauthorized: Only the property landlord can change complaint status or priority';
  END IF;

  IF p_new_status NOT IN ('Submitted', 'Reported', 'In Progress', 'Resolved', 'Reopened') THEN
    RAISE EXCEPTION 'Invalid complaint status: %', p_new_status;
  END IF;
  IF p_new_status = 'Resolved' AND trim(COALESCE(p_resolution_notes, '')) = '' THEN
    RAISE EXCEPTION 'Resolution notes are required when marking a complaint as Resolved';
  END IF;

  v_prev_status := v_ticket.status;

  UPDATE public.maintenance_tickets
  SET 
    status = p_new_status,
    priority = COALESCE(p_priority, priority),
    resolution_notes = COALESCE(p_resolution_notes, resolution_notes),
    resolved_at = CASE WHEN p_new_status = 'Resolved' THEN now() ELSE resolved_at END,
    estimated_resolution = CASE 
      WHEN p_new_status = 'Resolved' THEN COALESCE(p_resolution_notes, 'Maintenance work completed and verified.')
      WHEN p_new_status = 'In Progress' THEN COALESCE(p_resolution_notes, 'Technician dispatched and actively inspecting unit.')
      ELSE estimated_resolution
    END,
    updated_at = now()
  WHERE id = p_ticket_id;

  INSERT INTO public.maintenance_ticket_history (
    ticket_id,
    previous_status,
    new_status,
    changed_by,
    notes,
    created_at
  ) VALUES (
    p_ticket_id,
    v_prev_status,
    p_new_status,
    v_caller,
    p_resolution_notes,
    now()
  );

  IF v_caller = v_tenancy.landlord_id THEN
    v_recipient := v_tenancy.tenant_id;
  ELSE
    v_recipient := v_tenancy.landlord_id;
  END IF;

  IF v_recipient IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      notification_type,
      read_status,
      created_at
    ) VALUES (
      v_recipient,
      'Complaint #' || v_ticket.ticket_number || ' Status: ' || p_new_status,
      'Status updated to ' || p_new_status || '. ' || COALESCE(p_resolution_notes, ''),
      'maintenance_update',
      false,
      now()
    );
  END IF;

  INSERT INTO public.activity_logs (
    user_id,
    tenancy_id,
    action,
    details,
    created_at
  ) VALUES (
    v_caller,
    v_ticket.tenancy_id,
    'Maintenance Ticket Status Changed',
    jsonb_build_object(
      'ticket_id', p_ticket_id,
      'ticket_number', v_ticket.ticket_number,
      'previous_status', v_prev_status,
      'new_status', p_new_status,
      'notes', p_resolution_notes
    ),
    now()
  );

  RETURN jsonb_build_object('success', true, 'status', p_new_status);
END;
$$;

CREATE OR REPLACE FUNCTION public.reopen_maintenance_complaint(
  p_ticket_id UUID,
  p_reopen_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_ticket RECORD;
  v_tenancy RECORD;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_ticket FROM public.maintenance_tickets WHERE id = p_ticket_id;
  IF v_ticket IS NULL THEN
    RAISE EXCEPTION 'Ticket not found';
  END IF;

  SELECT * INTO v_tenancy FROM public.tenancies WHERE id = v_ticket.tenancy_id;
  IF v_tenancy IS NULL OR (v_tenancy.tenant_id != v_caller AND v_tenancy.landlord_id != v_caller) THEN
    RAISE EXCEPTION 'Unauthorized: Caller is not a tenancy participant';
  END IF;

  IF v_ticket.status != 'Resolved' THEN
    RAISE EXCEPTION 'Only resolved complaints can be reopened';
  END IF;

  IF trim(COALESCE(p_reopen_reason, '')) = '' THEN
    RAISE EXCEPTION 'A reason is required to reopen a resolved complaint';
  END IF;

  UPDATE public.maintenance_tickets
  SET 
    status = 'Reopened',
    reopened_at = now(),
    reopened_reason = p_reopen_reason,
    estimated_resolution = 'Reopened for inspection: ' || p_reopen_reason,
    updated_at = now()
  WHERE id = p_ticket_id;

  INSERT INTO public.maintenance_ticket_history (
    ticket_id,
    previous_status,
    new_status,
    changed_by,
    notes,
    created_at
  ) VALUES (
    p_ticket_id,
    'Resolved',
    'Reopened',
    v_caller,
    'Complaint reopened by tenant: ' || p_reopen_reason,
    now()
  );

  IF v_tenancy.landlord_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      notification_type,
      read_status,
      created_at
    ) VALUES (
      v_tenancy.landlord_id,
      'Complaint #' || v_ticket.ticket_number || ' Reopened',
      'Tenant reopened complaint #' || v_ticket.ticket_number || '. Reason: ' || p_reopen_reason,
      'maintenance_update',
      false,
      now()
    );
  END IF;

  RETURN jsonb_build_object('success', true, 'status', 'Reopened');
END;
$$;

CREATE OR REPLACE FUNCTION public.add_maintenance_ticket_message(
  p_ticket_id UUID,
  p_message TEXT,
  p_attachment_path TEXT DEFAULT NULL,
  p_attachment_name TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_ticket RECORD;
  v_tenancy RECORD;
  v_sender_role TEXT;
  v_recipient UUID;
  v_msg_id UUID;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_ticket FROM public.maintenance_tickets WHERE id = p_ticket_id;
  IF v_ticket IS NULL THEN
    RAISE EXCEPTION 'Ticket not found';
  END IF;

  SELECT * INTO v_tenancy FROM public.tenancies WHERE id = v_ticket.tenancy_id;
  IF v_tenancy IS NULL THEN
    RAISE EXCEPTION 'Tenancy not found';
  END IF;

  IF v_caller = v_tenancy.tenant_id THEN
    v_sender_role := 'tenant';
    v_recipient := v_tenancy.landlord_id;
  ELSIF v_caller = v_tenancy.landlord_id THEN
    v_sender_role := 'landlord';
    v_recipient := v_tenancy.tenant_id;
  ELSE
    RAISE EXCEPTION 'Unauthorized: Caller is neither tenant nor landlord';
  END IF;

  INSERT INTO public.maintenance_ticket_messages (
    ticket_id,
    sender_id,
    sender_role,
    message,
    attachment_path,
    attachment_name,
    created_at
  ) VALUES (
    p_ticket_id,
    v_caller,
    v_sender_role,
    p_message,
    p_attachment_path,
    p_attachment_name,
    now()
  ) RETURNING id INTO v_msg_id;

  UPDATE public.maintenance_tickets SET updated_at = now() WHERE id = p_ticket_id;

  IF v_recipient IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      notification_type,
      read_status,
      created_at
    ) VALUES (
      v_recipient,
      'New Message on Ticket #' || v_ticket.ticket_number,
      'Message from ' || v_sender_role || ': ' || substring(p_message from 1 for 100),
      'maintenance_update',
      false,
      now()
    );
  END IF;

  RETURN jsonb_build_object('success', true, 'message_id', v_msg_id);
END;
$$;


-- ====================================================================
-- RentShield Phase 7: Private Rental Documents, In-App Notifications
-- and Automated Payment Reminders
-- (Canonical standalone migration: supabase/migrations/20261228_phase7_documents_notifications_reminders.sql)
-- ====================================================================

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata';

ALTER TABLE public.rental_documents
  ADD COLUMN IF NOT EXISTS property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS original_filename TEXT,
  ADD COLUMN IF NOT EXISTS mime_type TEXT,
  ADD COLUMN IF NOT EXISTS file_size_bytes BIGINT,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS archived_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_notification_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_notification_type_check
  CHECK (notification_type IN (
    'rent_due', 'rent_overdue', 'utility_due', 'utility_overdue',
    'payment_received', 'maintenance_update', 'document_uploaded',
    'tenancy_update', 'general'
  ));

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS tenancy_id UUID REFERENCES public.tenancies(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS link_tab TEXT,
  ADD COLUMN IF NOT EXISTS entity_type TEXT,
  ADD COLUMN IF NOT EXISTS entity_id TEXT,
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS dedupe_key TEXT;

DROP POLICY IF EXISTS "System/Users insert notifications" ON public.notifications;
CREATE POLICY "Authorized parties insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND (
      user_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.tenancies t
        WHERE (t.tenant_id = auth.uid() AND t.landlord_id = public.notifications.user_id)
           OR (t.landlord_id = auth.uid() AND t.tenant_id = public.notifications.user_id)
      )
    )
  );
