import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  TenantDashboardData,
  Tenancy,
  Property,
  UserProfile,
  RentPayment,
  UtilityBill,
  SecurityDeposit,
  DbRentalDocument,
  DbMaintenanceTicket,
  NotificationItem,
  ActivityLog,
  PaymentMethod,
  TicketCategory,
  TicketPriority,
  DbDocumentType
} from '../types';

export interface ServiceResponse<T> {
  data: T | null;
  error: string | null;
}

/**
 * Format currency values in Indian Rupees (₹)
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format dates into India standard readable format (e.g. '15 Oct 2026')
 */
export function formatDateIN(dateStr?: string | null): string {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr;
  }
}

/**
 * Fetches the entire unified tenant dashboard state from Supabase
 */
export async function fetchTenantDashboardData(userId: string): Promise<ServiceResponse<TenantDashboardData>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Supabase is not configured in .env.local' };
  }

  try {
    // 1. Fetch Active Tenancy
    const { data: tenancyRows, error: tenancyError } = await supabase
      .from('tenancies')
      .select(`
        *,
        property:properties(*),
        landlord:profiles!landlord_id(*)
      `)
      .eq('tenant_id', userId)
      .order('created_at', { ascending: false });

    if (tenancyError) {
      console.error('Error fetching tenancies:', tenancyError);
      return { data: null, error: `Failed to load tenancy: ${tenancyError.message}` };
    }

    // If no tenancy exists for this tenant, return empty data structure
    if (!tenancyRows || tenancyRows.length === 0) {
      return {
        data: {
          tenancy: null,
          property: null,
          landlord: null,
          rentPayments: [],
          utilityBills: [],
          securityDeposit: null,
          documents: [],
          tickets: [],
          notifications: [],
          activities: [],
        },
        error: null,
      };
    }

    const activeTenancy = (tenancyRows.find(t => t.status === 'active') || tenancyRows[0]) as unknown as Tenancy;
    const property = activeTenancy.property as unknown as Property;
    const landlord = activeTenancy.landlord as unknown as UserProfile;

    // 2. Fetch parallel relational records
    const [
      paymentsRes,
      billsRes,
      depositRes,
      docsRes,
      ticketsRes,
      notifsRes,
      activitiesRes,
    ] = await Promise.all([
      supabase
        .from('rent_payments')
        .select('*')
        .eq('tenancy_id', activeTenancy.id)
        .order('due_date', { ascending: false }),

      supabase
        .from('utility_bills')
        .select('*')
        .eq('tenancy_id', activeTenancy.id)
        .order('due_date', { ascending: false }),

      supabase
        .from('security_deposits')
        .select('*')
        .eq('tenancy_id', activeTenancy.id)
        .maybeSingle(),

      supabase
        .from('rental_documents')
        .select('*')
        .eq('tenancy_id', activeTenancy.id)
        .order('upload_date', { ascending: false }),

      supabase
        .from('maintenance_tickets')
        .select('*')
        .eq('tenancy_id', activeTenancy.id)
        .order('created_at', { ascending: false }),

      supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(10),

      supabase
        .from('activity_logs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(15),
    ]);

    const dashboardData: TenantDashboardData = {
      tenancy: activeTenancy,
      property: property || null,
      landlord: landlord || null,
      rentPayments: (paymentsRes.data as RentPayment[]) || [],
      utilityBills: (billsRes.data as UtilityBill[]) || [],
      securityDeposit: (depositRes.data as SecurityDeposit) || null,
      documents: (docsRes.data as DbRentalDocument[]) || [],
      tickets: (ticketsRes.data as DbMaintenanceTicket[]) || [],
      notifications: (notifsRes.data as NotificationItem[]) || [],
      activities: (activitiesRes.data as ActivityLog[]) || [],
    };

    return { data: dashboardData, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Fatal error loading tenant dashboard:', err);
    return { data: null, error: msg };
  }
}

/**
 * Record a rent payment made by the tenant
 */
export async function recordRentPayment(params: {
  tenancyId: string;
  userId: string;
  billingPeriod: string;
  amountDue: number;
  amountPaid: number;
  paymentMethod: PaymentMethod;
  transactionRef: string;
  paymentDate?: string;
  notes?: string;
}): Promise<ServiceResponse<RentPayment>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const receiptNum = `RSH-INR-${Date.now().toString().slice(-6)}`;
    const nowIso = new Date().toISOString();

    const { data, error } = await supabase
      .from('rent_payments')
      .insert({
        tenancy_id: params.tenancyId,
        billing_period: params.billingPeriod,
        amount_due: params.amountDue,
        amount_paid: params.amountPaid,
        due_date: params.paymentDate || nowIso.split('T')[0],
        payment_date: nowIso,
        payment_method: params.paymentMethod,
        transaction_ref: params.transactionRef,
        receipt_number: receiptNum,
        status: params.amountPaid >= params.amountDue ? 'paid' : 'partially_paid',
        notes: params.notes || 'Recorded via Tenant Portal',
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // Log user activity
    await supabase.from('activity_logs').insert({
      user_id: params.userId,
      tenancy_id: params.tenancyId,
      action: 'Rent Payment Recorded',
      details: {
        amount: params.amountPaid,
        period: params.billingPeriod,
        method: params.paymentMethod,
        receipt: receiptNum,
      },
    });

    // Create confirmation notification
    await supabase.from('notifications').insert({
      user_id: params.userId,
      title: 'Payment Recorded Successfully',
      message: `Rent payment of ${formatINR(params.amountPaid)} for ${params.billingPeriod} has been recorded (Receipt: ${receiptNum}).`,
      notification_type: 'payment_received',
    });

    return { data: data as RentPayment, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Submit a maintenance complaint / ticket
 */
export async function createMaintenanceTicket(params: {
  tenancyId: string;
  userId: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
}): Promise<ServiceResponse<DbMaintenanceTicket>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const ticketNum = `TICK-${Math.floor(1000 + Math.random() * 9000)}`;

    const { data, error } = await supabase
      .from('maintenance_tickets')
      .insert({
        tenancy_id: params.tenancyId,
        ticket_number: ticketNum,
        title: params.title.trim(),
        description: params.description.trim(),
        category: params.category,
        priority: params.priority,
        status: 'Reported',
        estimated_resolution: 'Inspection scheduled within 24-48 hours',
        photos_count: 1,
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.userId,
      tenancy_id: params.tenancyId,
      action: 'Maintenance Complaint Filed',
      details: {
        ticket: ticketNum,
        title: params.title,
        category: params.category,
      },
    });

    // Create notification
    await supabase.from('notifications').insert({
      user_id: params.userId,
      title: 'Maintenance Ticket Submitted',
      message: `Your ticket #${ticketNum} ("${params.title}") has been registered with property management.`,
      notification_type: 'maintenance_update',
    });

    return { data: data as DbMaintenanceTicket, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Upload / Record a rental document
 */
export async function uploadRentalDocument(params: {
  tenancyId: string;
  userId: string;
  name: string;
  documentType: DbDocumentType;
  fileSize?: string;
}): Promise<ServiceResponse<DbRentalDocument>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const storagePath = `documents/${params.tenancyId}/${Date.now()}_${params.name.replace(/\s+/g, '_')}`;

    const { data, error } = await supabase
      .from('rental_documents')
      .insert({
        tenancy_id: params.tenancyId,
        name: params.name.trim(),
        document_type: params.documentType,
        storage_path: storagePath,
        file_size: params.fileSize || '1.8 MB',
        is_verified: true,
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.userId,
      tenancy_id: params.tenancyId,
      action: 'Document Uploaded',
      details: {
        document: params.name,
        type: params.documentType,
      },
    });

    return { data: data as DbRentalDocument, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Pay or reconcile a utility bill
 */
export async function payUtilityBill(params: {
  billId: string;
  userId: string;
  tenancyId: string;
  paymentRef?: string;
}): Promise<ServiceResponse<UtilityBill>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const nowIso = new Date().toISOString();
    const effectiveRef = params.paymentRef || `UPI-PAY-${Math.floor(100000 + Math.random() * 900000)}`;

    const { data, error } = await supabase
      .from('utility_bills')
      .update({
        status: 'paid',
        payment_date: nowIso,
        payment_ref: effectiveRef,
      })
      .eq('id', params.billId)
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.userId,
      tenancy_id: params.tenancyId,
      action: 'Utility Bill Settled',
      details: {
        bill_id: params.billId,
        ref: params.paymentRef,
      },
    });

    return { data: data as UtilityBill, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Seed a real test tenancy in Supabase for the current user
 * Useful for 1-click onboarding or instant verification in the user's live database!
 */
export async function seedDemoTenancyForUser(
  userId: string,
  _userEmail: string,
  _userName: string
): Promise<ServiceResponse<TenantDashboardData>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const landlordId = '11111111-1111-4111-a111-111111111111';

    // 1. Preferred & Secure Method: Call Database RPC with elevated security definer
    const { data: rpcData, error: rpcError } = await supabase.rpc('seed_demo_tenancy_for_user', {
      target_tenant_id: userId,
    });

    if (!rpcError && rpcData?.success) {
      return await fetchTenantDashboardData(userId);
    }

    if (rpcError && rpcError.message.includes('seed_demo_tenancy_for_user')) {
      return {
        data: null,
        error: 'Please run the "20261016_fix_sample_tenancy_rpc.sql" script in your Supabase SQL Editor to enable 1-click sample tenancy creation.',
      };
    }

    // 2. Client-side fallback: Check if a property already exists
    const { data: existingProps } = await supabase
      .from('properties')
      .select('*')
      .limit(1);

    if (existingProps && existingProps.length > 0) {
      const prop = existingProps[0];
      const { data: tenancy, error: tenErr } = await supabase
        .from('tenancies')
        .insert({
          property_id: prop.id,
          tenant_id: userId,
          landlord_id: prop.landlord_id,
          rent_amount: prop.monthly_rent || 24500.00,
          start_date: '2026-01-01',
          end_date: '2026-12-31',
          due_day_of_month: 5,
          status: 'active',
        })
        .select()
        .single();

      if (!tenErr && tenancy) {
        return await fetchTenantDashboardData(userId);
      }
    }

    if (rpcError) {
      return { data: null, error: rpcError.message };
    }

    // 2. Create the Property
    const { data: property, error: propErr } = await supabase
      .from('properties')
      .insert({
        landlord_id: landlordId,
        name: 'Oakwood Manor Luxury Apartments',
        unit_number: 'Apt 4B - 4th Floor',
        address: '14/2 12th Main Rd, HAL 2nd Stage, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560038',
        property_type: '2BHK',
        monthly_rent: 24500.00,
        security_deposit: 150000.00,
      })
      .select()
      .single();

    if (propErr || !property) {
      // Fallback if property already exists
      const { data: existingProp } = await supabase
        .from('properties')
        .select('*')
        .eq('landlord_id', landlordId)
        .limit(1)
        .single();

      if (!existingProp) {
        return { data: null, error: propErr?.message || 'Failed to create property' };
      }
    }

    const activeProperty = property || (await supabase.from('properties').select('*').eq('landlord_id', landlordId).single()).data;

    // 3. Create the Tenancy contract
    const { data: tenancy, error: tenErr } = await supabase
      .from('tenancies')
      .insert({
        property_id: activeProperty.id,
        tenant_id: userId,
        landlord_id: landlordId,
        rent_amount: 24500.00,
        start_date: '2026-01-01',
        end_date: '2026-12-31',
        due_day_of_month: 5,
        status: 'active',
      })
      .select()
      .single();

    if (tenErr || !tenancy) {
      return { data: null, error: `Failed to link tenancy: ${tenErr?.message}` };
    }

    // 4. Seed Rent Payments (Past and Current)
    await supabase.from('rent_payments').insert([
      {
        tenancy_id: tenancy.id,
        billing_period: 'October 2026',
        amount_due: 24500.00,
        amount_paid: 24500.00,
        due_date: '2026-10-05',
        payment_date: '2026-10-04T10:30:00Z',
        payment_method: 'UPI',
        transaction_ref: 'UPI-98421039824',
        receipt_number: 'RSH-INR-2026-10-01',
        status: 'paid',
        notes: 'Timely payment via PhonePe AutoPay',
      },
      {
        tenancy_id: tenancy.id,
        billing_period: 'November 2026',
        amount_due: 24500.00,
        amount_paid: 0.00,
        due_date: '2026-11-05',
        status: 'pending',
        notes: 'Upcoming billing cycle',
      },
    ]);

    // 5. Seed Utility Bills
    await supabase.from('utility_bills').insert([
      {
        tenancy_id: tenancy.id,
        utility_type: 'electricity',
        provider_name: 'BESCOM Bengaluru',
        billing_period: 'September 2026',
        amount: 1850.00,
        due_date: '2026-10-20',
        status: 'pending',
      },
      {
        tenancy_id: tenancy.id,
        utility_type: 'water',
        provider_name: 'BWSSB Indiranagar',
        billing_period: 'September 2026',
        amount: 420.00,
        due_date: '2026-10-18',
        status: 'paid',
        payment_date: '2026-10-10T12:00:00Z',
        payment_ref: 'BWSSB-PAY-7729',
      },
      {
        tenancy_id: tenancy.id,
        utility_type: 'maintenance',
        provider_name: 'Oakwood OA Association',
        billing_period: 'October 2026',
        amount: 2500.00,
        due_date: '2026-10-25',
        status: 'pending',
      },
    ]);

    // 6. Seed Security Deposit
    await supabase.from('security_deposits').insert({
      tenancy_id: tenancy.id,
      deposit_amount: 150000.00,
      amount_returned: 0.00,
      deductions_amount: 0.00,
      deduction_records: [],
      status: 'held',
      bank_guarantee_ref: 'HDFC-ESCROW-BLR-884129',
    });

    // 7. Seed Rental Documents
    await supabase.from('rental_documents').insert([
      {
        tenancy_id: tenancy.id,
        name: 'Registered Lease Agreement (11 Months)',
        document_type: 'lease_agreement',
        storage_path: `documents/${tenancy.id}/lease_agreement_2026.pdf`,
        file_size: '3.4 MB',
        is_verified: true,
      },
      {
        tenancy_id: tenancy.id,
        name: 'October 2026 Digital Rent Receipt',
        document_type: 'rent_receipt',
        storage_path: `documents/${tenancy.id}/receipt_oct_2026.pdf`,
        file_size: '412 KB',
        is_verified: true,
      },
      {
        tenancy_id: tenancy.id,
        name: 'Move-in Video & Photographic Inspection',
        document_type: 'move_in_inspection',
        storage_path: `documents/${tenancy.id}/inspection_report.pdf`,
        file_size: '12.8 MB',
        is_verified: true,
      },
    ]);

    // 8. Seed Maintenance Tickets
    await supabase.from('maintenance_tickets').insert([
      {
        tenancy_id: tenancy.id,
        ticket_number: 'TICK-8041',
        title: 'Master Bathroom Mixer Tap Pressure Drop',
        description: 'Low water flow from the thermostatic mixer shower valve.',
        category: 'Plumbing',
        priority: 'Medium',
        status: 'In Progress',
        estimated_resolution: 'Technician visit scheduled today at 4:30 PM',
        photos_count: 2,
      },
      {
        tenancy_id: tenancy.id,
        ticket_number: 'TICK-7910',
        title: 'Balcony Weatherproof Power Socket Replacement',
        description: 'Outdoor socket tripping during heavy monsoon rains.',
        category: 'Electrical',
        priority: 'High',
        status: 'Resolved',
        estimated_resolution: 'Waterproof IP66 enclosure installed',
        photos_count: 1,
      },
    ]);

    // 9. Seed Activity Log & Notification
    await supabase.from('activity_logs').insert([
      {
        user_id: userId,
        tenancy_id: tenancy.id,
        action: 'Tenancy Initialized & Verified',
        details: { property: 'Oakwood Manor Apt 4B', rent: 24500 },
      },
      {
        user_id: userId,
        tenancy_id: tenancy.id,
        action: 'October Rent Paid',
        details: { amount: 24500, method: 'UPI' },
      },
    ]);

    await supabase.from('notifications').insert({
      user_id: userId,
      title: 'Welcome to RentShield Hub',
      message: `Your tenancy for ${activeProperty.name} (${activeProperty.unit_number}) is fully active.`,
      notification_type: 'general',
    });

    // Re-fetch clean dashboard state
    return await fetchTenantDashboardData(userId);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Error seeding tenancy:', err);
    return { data: null, error: msg };
  }
}
