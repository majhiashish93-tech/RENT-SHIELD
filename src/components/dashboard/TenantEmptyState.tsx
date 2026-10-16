import React, { useState } from 'react';
import { Home, Sparkles, RefreshCw, KeyRound, CheckCircle2, ShieldCheck, Loader2, Code2, Copy, Check, ExternalLink, X } from 'lucide-react';

interface TenantEmptyStateProps {
  userName: string;
  userEmail: string;
  onRefresh: () => void;
  onSeedDemo: () => Promise<void>;
}

const SAMPLE_TENANCY_SQL = `-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/norklhadtpncrganegwv/sql/new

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
  );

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
`;

export const TenantEmptyState: React.FC<TenantEmptyStateProps> = ({
  userName,
  userEmail,
  onRefresh,
  onSeedDemo,
}) => {
  const [isSeeding, setIsSeeding] = useState(false);
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSeed = async () => {
    setIsSeeding(true);
    await onSeedDemo();
    setIsSeeding(false);
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SAMPLE_TENANCY_SQL);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6">
      <div className="bg-white dark:bg-navy-900 rounded-3xl p-8 sm:p-12 shadow-card border border-slate-200 dark:border-navy-800 text-center relative overflow-hidden">
        
        {/* Glow backdrop */}
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Central Icon */}
        <div className="w-20 h-20 rounded-3xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto mb-6 shadow-sm">
          <Home className="w-10 h-10" />
        </div>

        {/* Title & User Greeting */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300 text-xs font-semibold mb-3">
          <KeyRound className="w-3.5 h-3.5 text-teal-500" />
          <span>Tenant Account Verified &bull; {userEmail}</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tracking-tight mb-3">
          Welcome, {userName}!
        </h2>

        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed mb-8">
          Your profile is secured by PostgreSQL Row Level Security. However, you currently have <strong>no active property or tenancy contract</strong> linked to your profile in Supabase.
        </p>

        {/* Informational Guidance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left mb-8 max-w-2xl mx-auto">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200/80 dark:border-navy-800">
            <div className="flex items-center gap-2 mb-2 text-slate-900 dark:text-white font-bold text-xs">
              <ShieldCheck className="w-4 h-4 text-teal-500" />
              <span>Option 1: Wait for Landlord Invite</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              When your landlord creates a tenancy for your apartment using your email address (<strong>{userEmail}</strong>), all contract records, rent ledgers, and deposit receipts will appear here automatically.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-teal-50/60 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60">
            <div className="flex items-center gap-2 mb-2 text-teal-900 dark:text-teal-200 font-bold text-xs">
              <Sparkles className="w-4 h-4 text-teal-500" />
              <span>Option 2: Populate Sample Tenancy</span>
            </div>
            <p className="text-xs text-teal-800 dark:text-teal-300 leading-relaxed">
              Instantly create a real database-backed tenancy contract in your Supabase project (Oakwood Manor, Apt 4B) to evaluate live rent payments, utility bills, deposit escrow, and complaint tickets.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={handleSeed}
            disabled={isSeeding}
            className="px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {isSeeding ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating Database Records...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Initialize Real Sample Tenancy</span>
              </>
            )}
          </button>

          <button
            onClick={onRefresh}
            className="px-5 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-750 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-navy-700 flex items-center gap-2 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Check for Active Tenancy</span>
          </button>
        </div>

        {/* View SQL Link */}
        <div className="mt-4">
          <button
            onClick={() => setShowSqlModal(true)}
            className="text-xs text-teal-600 dark:text-teal-400 hover:underline font-semibold inline-flex items-center gap-1.5"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Need to enable 1-click sample tenancy in Supabase? View SQL script</span>
          </button>
        </div>

        {/* Security assurance */}
        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-navy-800 flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>Real-time cloud synchronization &bull; Encrypted database queries &bull; Zero placeholder data</span>
        </div>

      </div>

      {/* SQL Setup Modal */}
      {showSqlModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/75 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-navy-900 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-elevated border border-slate-200 dark:border-navy-800 relative max-h-[90vh] flex flex-col text-left">
            
            <button
              onClick={() => setShowSqlModal(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                <Code2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Enable 1-Click Sample Tenancy in Supabase
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Run this security definer function once in your Supabase SQL Editor
                </p>
              </div>
            </div>

            <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-decimal list-inside mb-4">
              <li>Click <strong>&quot;Open Supabase SQL Editor&quot;</strong> below (or navigate to your Supabase project).</li>
              <li>Click <strong>&quot;Copy SQL Script&quot;</strong>.</li>
              <li>Paste the SQL into the editor and click <strong>&quot;Run&quot;</strong>.</li>
              <li>Return here and click <strong>&quot;Initialize Real Sample Tenancy&quot;</strong>!</li>
            </ol>

            <div className="relative flex-1 overflow-hidden rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-900 mb-4">
              <div className="absolute top-2 right-2 z-10">
                <button
                  onClick={handleCopySql}
                  className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy SQL Script'}</span>
                </button>
              </div>
              <pre className="p-4 text-slate-200 font-mono text-[11px] overflow-auto max-h-60 leading-relaxed">
                <code>{SAMPLE_TENANCY_SQL}</code>
              </pre>
            </div>

            <div className="flex items-center justify-between pt-2">
              <a
                href="https://supabase.com/dashboard/project/norklhadtpncrganegwv/sql/new"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl shadow inline-flex items-center gap-1.5 transition-all"
              >
                <span>Open Supabase SQL Editor</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={() => setShowSqlModal(false)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-xl"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
