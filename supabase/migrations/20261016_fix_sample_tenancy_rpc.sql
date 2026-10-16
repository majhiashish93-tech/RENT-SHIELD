-- ====================================================================
-- RentShield: Fix Sample Tenancy Creation (RPC with Security Definer)
-- Migration: 20261016_fix_sample_tenancy_rpc.sql
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/norklhadtpncrganegwv/sql/new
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

  -- 1. Check if tenancy already exists for this tenant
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

-- Grant execution to authenticated users
GRANT EXECUTE ON FUNCTION public.seed_demo_tenancy_for_user(UUID) TO authenticated;

