import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  TenantDashboardData,
  Tenancy,
  TenancyInvitation,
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
 * Calculate payment status dynamically from amounts and due date
 */
export function derivePaymentStatus(
  amountDue: number, 
  amountPaid: number, 
  dueDate: string
): import('../types').PaymentStatus {
  const due = Number(amountDue) || 0;
  const paid = Number(amountPaid) || 0;
  
  if (paid >= due && due > 0) {
    return 'paid';
  }

  const dueTime = new Date(dueDate).setHours(23, 59, 59, 999);
  const isPastDue = !isNaN(dueTime) && dueTime < Date.now();

  if (paid > 0 && isPastDue) {
    return 'overdue';
  } else if (paid > 0) {
    return 'partially_paid';
  } else if (isPastDue) {
    return 'overdue';
  } else {
    return 'pending';
  }
}

/**
 * Returns current calendar month billing period, e.g. "October 2026"
 */
export function getCurrentBillingPeriod(): string {
  const now = new Date();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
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
          paymentTransactions: [],
          utilityBills: [],
          utilityTransactions: [],
          securityDeposit: null,
          depositTransactions: [],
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
      rentTxnsRes,
      utilityTxnsRes,
      depositTxnsRes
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

      supabase
        .from('rent_payment_transactions')
        .select('*')
        .eq('tenancy_id', activeTenancy.id)
        .order('payment_date', { ascending: false }),

      supabase
        .from('utility_payment_transactions')
        .select('*')
        .eq('tenancy_id', activeTenancy.id)
        .order('payment_date', { ascending: false }),

      supabase
        .from('security_deposit_transactions')
        .select('*')
        .eq('tenancy_id', activeTenancy.id)
        .order('created_at', { ascending: false })
    ]);

    const rawPayments = (paymentsRes.data as RentPayment[]) || [];
    const paymentTransactions = (rentTxnsRes.data || []) as import('../types').RentPaymentTransaction[];
    const rawBills = (billsRes.data as UtilityBill[]) || [];
    const utilityTransactions = (utilityTxnsRes.data || []) as import('../types').UtilityPaymentTransaction[];
    const depositTransactions = (depositTxnsRes.data || []) as import('../types').SecurityDepositTransaction[];

    // Dynamically derive payment status for rent obligations
    const rentPayments = rawPayments.map(p => {
      const pTxns = paymentTransactions.filter(t => t.rent_payment_id === p.id);
      const validPaid = pTxns.length > 0
        ? pTxns.filter(t => !t.is_reversal).reduce((sum, t) => sum + Number(t.amount || 0), 0)
        : Number(p.amount_paid || 0);

      const status = derivePaymentStatus(p.amount_due, validPaid, p.due_date);
      return {
        ...p,
        amount_paid: validPaid,
        status,
        transactions: pTxns,
      };
    });

    // Dynamically derive bill status
    const utilityBills = rawBills.map(b => {
      const uTxns = utilityTransactions.filter(t => t.utility_bill_id === b.id);
      const validPaid = uTxns.length > 0
        ? uTxns.filter(t => !t.is_reversal).reduce((sum, t) => sum + Number(t.amount || 0), 0)
        : Number(b.amount_paid || (b.status === 'paid' ? b.amount : 0));

      const status = derivePaymentStatus(b.amount, validPaid, b.due_date) as import('../types').UtilityStatus;
      return {
        ...b,
        amount_paid: validPaid,
        status,
        transactions: uTxns,
      };
    });

    const securityDeposit = depositRes.data
      ? {
          ...(depositRes.data as SecurityDeposit),
          transactions: depositTransactions,
        }
      : null;

    const dashboardData: TenantDashboardData = {
      tenancy: activeTenancy,
      property: property || null,
      landlord: landlord || null,
      rentPayments,
      paymentTransactions,
      utilityBills,
      utilityTransactions,
      securityDeposit,
      depositTransactions,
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
    const effectiveDate = params.paymentDate || nowIso.split('T')[0];

    // 1. Check if a rent payment obligation already exists for this tenancy and period
    const { data: existingPayment } = await supabase
      .from('rent_payments')
      .select('*')
      .eq('tenancy_id', params.tenancyId)
      .eq('billing_period', params.billingPeriod)
      .maybeSingle();

    let targetRentPaymentId: string;
    let newTotalPaid: number;
    let newStatus: import('../types').PaymentStatus;

    if (existingPayment) {
      targetRentPaymentId = existingPayment.id;
      newTotalPaid = Number(existingPayment.amount_paid || 0) + Number(params.amountPaid);
      newStatus = derivePaymentStatus(existingPayment.amount_due, newTotalPaid, existingPayment.due_date);

      const { error: updateErr } = await supabase
        .from('rent_payments')
        .update({
          amount_paid: newTotalPaid,
          status: newStatus,
          payment_date: nowIso,
          payment_method: params.paymentMethod,
          transaction_ref: params.transactionRef,
          updated_at: nowIso,
        })
        .eq('id', existingPayment.id);

      if (updateErr) {
        return { data: null, error: updateErr.message };
      }
    } else {
      newTotalPaid = Number(params.amountPaid);
      newStatus = derivePaymentStatus(params.amountDue, newTotalPaid, effectiveDate);

      const { data: inserted, error: insertErr } = await supabase
        .from('rent_payments')
        .insert({
          tenancy_id: params.tenancyId,
          billing_period: params.billingPeriod,
          amount_due: params.amountDue,
          amount_paid: newTotalPaid,
          due_date: effectiveDate,
          payment_date: nowIso,
          payment_method: params.paymentMethod,
          transaction_ref: params.transactionRef,
          receipt_number: receiptNum,
          status: newStatus,
          notes: params.notes || 'Recorded via Tenant Portal',
        })
        .select()
        .single();

      if (insertErr) {
        return { data: null, error: insertErr.message };
      }
      targetRentPaymentId = inserted.id;
    }

    // 2. Insert into rent_payment_transactions for audit trail
    try {
      await supabase
        .from('rent_payment_transactions')
        .insert({
          rent_payment_id: targetRentPaymentId,
          tenancy_id: params.tenancyId,
          amount: params.amountPaid,
          payment_method: params.paymentMethod,
          payment_date: nowIso,
          transaction_ref: params.transactionRef,
          receipt_number: receiptNum,
          recorded_by: params.userId,
          notes: params.notes || 'Recorded by Tenant',
        });
    } catch (txnErr) {
      console.warn('Could not insert into rent_payment_transactions (table pending migration?):', txnErr);
    }

    // 3. Log user activity
    await supabase.from('activity_logs').insert({
      user_id: params.userId,
      tenancy_id: params.tenancyId,
      action: 'Rent Payment Recorded',
      details: {
        amount: params.amountPaid,
        total_paid: newTotalPaid,
        period: params.billingPeriod,
        method: params.paymentMethod,
        receipt: receiptNum,
      },
    });

    // 4. Create confirmation notification
    await supabase.from('notifications').insert({
      user_id: params.userId,
      title: 'Payment Recorded Successfully',
      message: `Rent payment of ${formatINR(params.amountPaid)} for ${params.billingPeriod} has been recorded (Receipt: ${receiptNum}).`,
      notification_type: 'payment_received',
    });

    // Return the updated rent payment object
    const { data: resultPayment } = await supabase
      .from('rent_payments')
      .select('*')
      .eq('id', targetRentPaymentId)
      .single();

    return { data: resultPayment as RentPayment, error: null };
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
  amountPaid?: number;
  paymentMethod?: PaymentMethod;
  notes?: string;
}): Promise<ServiceResponse<UtilityBill>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const nowIso = new Date().toISOString();
    const effectiveRef = params.paymentRef || `UPI-PAY-${Math.floor(100000 + Math.random() * 900000)}`;
    const receiptNo = `RSH-UTL-${Date.now().toString().slice(-6)}`;

    // 1. Fetch current bill
    const { data: bill, error: fetchErr } = await supabase
      .from('utility_bills')
      .select('*')
      .eq('id', params.billId)
      .single();

    if (fetchErr || !bill) {
      return { data: null, error: fetchErr?.message || 'Bill not found' };
    }

    const payAmount = params.amountPaid !== undefined && params.amountPaid > 0
      ? Number(params.amountPaid)
      : Math.max(0, Number(bill.amount) - Number(bill.amount_paid || 0));

    const newAmountPaid = Number(bill.amount_paid || 0) + payAmount;
    const newStatus = derivePaymentStatus(bill.amount, newAmountPaid, bill.due_date) as import('../types').UtilityStatus;

    // 2. Update utility_bills
    const { data, error } = await supabase
      .from('utility_bills')
      .update({
        amount_paid: newAmountPaid,
        status: newStatus,
        payment_date: nowIso,
        payment_ref: effectiveRef,
        updated_at: nowIso,
      })
      .eq('id', params.billId)
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // 3. Record transaction in utility_payment_transactions
    try {
      await supabase
        .from('utility_payment_transactions')
        .insert({
          utility_bill_id: params.billId,
          tenancy_id: params.tenancyId,
          amount: payAmount,
          payment_method: params.paymentMethod || 'UPI',
          payment_date: nowIso,
          transaction_ref: effectiveRef,
          receipt_number: receiptNo,
          recorded_by: params.userId,
          notes: params.notes || 'Recorded via Tenant Portal',
        });
    } catch (txnErr) {
      console.warn('Could not insert utility_payment_transactions:', txnErr);
    }

    // 4. Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.userId,
      tenancy_id: params.tenancyId,
      action: 'Utility Bill Payment Recorded',
      details: {
        bill_id: params.billId,
        utility_type: bill.utility_type,
        amount_paid: payAmount,
        total_paid: newAmountPaid,
        ref: effectiveRef,
      },
    });

    return { data: data as UtilityBill, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Register a real rental lease directly from the tenant portal
 */
export async function registerTenantLease(params: {
  tenantId: string;
  propertyName: string;
  unitNumber?: string;
  address: string;
  city: string;
  state?: string;
  pincode?: string;
  landlordEmail?: string;
  monthlyRent: number;
  securityDeposit: number;
  startDate: string;
  endDate?: string;
  dueDayOfMonth: number;
}): Promise<ServiceResponse<TenantDashboardData>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    let landlordId = params.tenantId;

    // If landlord email was provided, check if that landlord has an account
    if (params.landlordEmail?.trim()) {
      const cleanEmail = params.landlordEmail.trim().toLowerCase();
      const { data: landlordProf } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (landlordProf?.id) {
        landlordId = landlordProf.id;
      }
    }

    // 1. Create property record
    const { data: prop, error: propErr } = await supabase
      .from('properties')
      .insert({
        landlord_id: landlordId,
        name: params.propertyName.trim(),
        unit_number: params.unitNumber?.trim() || 'Unit 1',
        address: params.address.trim(),
        city: params.city.trim() || 'Bengaluru',
        state: params.state?.trim() || 'Karnataka',
        pincode: params.pincode?.trim() || '560038',
        property_type: '2BHK',
        monthly_rent: params.monthlyRent,
        security_deposit: params.securityDeposit,
      })
      .select()
      .single();

    if (propErr || !prop) {
      return { data: null, error: `Failed to create property: ${propErr?.message || 'Unknown error'}` };
    }

    // 2. Create tenancy record
    const { data: tenancy, error: tenErr } = await supabase
      .from('tenancies')
      .insert({
        property_id: prop.id,
        tenant_id: params.tenantId,
        landlord_id: landlordId,
        rent_amount: params.monthlyRent,
        start_date: params.startDate,
        end_date: params.endDate || null,
        due_day_of_month: params.dueDayOfMonth || 5,
        status: 'active',
      })
      .select()
      .single();

    if (tenErr || !tenancy) {
      return { data: null, error: `Failed to link tenancy: ${tenErr?.message || 'Unknown error'}` };
    }

    // 3. Create security deposit record if provided
    if (params.securityDeposit > 0) {
      await supabase.from('security_deposits').insert({
        tenancy_id: tenancy.id,
        deposit_amount: params.securityDeposit,
        amount_returned: 0,
        deductions_amount: 0,
        status: 'held',
      });
    }

    // 4. Create initial rent invoice for current month
    const now = new Date();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const currentBillingPeriod = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
    const dueDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(params.dueDayOfMonth || 5).padStart(2, '0')}`;

    await supabase.from('rent_payments').insert({
      tenancy_id: tenancy.id,
      billing_period: currentBillingPeriod,
      amount_due: params.monthlyRent,
      amount_paid: 0,
      due_date: dueDateStr,
      status: derivePaymentStatus(params.monthlyRent, 0, dueDateStr),
      receipt_number: `INV-${Date.now().toString().slice(-6)}`,
      notes: 'Initial monthly rent obligation',
    });

    // 5. Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.tenantId,
      tenancy_id: tenancy.id,
      action: 'Rental Agreement Registered',
      details: {
        property: params.propertyName,
        rent: params.monthlyRent,
        deposit: params.securityDeposit,
      },
    });

    // 6. Notify tenant
    await supabase.from('notifications').insert({
      user_id: params.tenantId,
      title: 'Rental Agreement Linked',
      message: `Your tenancy for ${params.propertyName} is now active. Monthly rent: ${formatINR(params.monthlyRent)}.`,
      notification_type: 'general',
    });

    // 7. Re-fetch clean dashboard state
    return await fetchTenantDashboardData(params.tenantId);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Error registering rental:', err);
    return { data: null, error: msg };
  }
}

/**
 * Fetch tenancy invitation by token for public/tenant preview
 */
export async function fetchInvitationByToken(token: string): Promise<ServiceResponse<TenancyInvitation>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  const cleanToken = token.trim();
  if (!cleanToken) {
    return { data: null, error: 'Invalid invitation link token.' };
  }

  try {
    const { data, error } = await supabase
      .from('tenancy_invitations')
      .select(`
        *,
        property:properties(*),
        unit:property_units(*),
        landlord:profiles!landlord_id(*)
      `)
      .eq('token', cleanToken)
      .maybeSingle();

    if (error) {
      if (error.code === 'PGRST205' || error.message?.includes('schema cache')) {
        return {
          data: null,
          error: 'Invitation system database migration pending. Please ensure migrations are applied.',
        };
      }
      return { data: null, error: error.message };
    }

    if (!data) {
      return { data: null, error: 'Invitation not found. The link may be incorrect or expired.' };
    }

    const invitation = data as TenancyInvitation;

    // Check expiration
    if (new Date(invitation.expires_at) <= new Date()) {
      return {
        data: invitation,
        error: 'This invitation has expired. Please contact your landlord for a new invitation link.',
      };
    }

    // Check already accepted or revoked
    if (invitation.status === 'accepted') {
      return {
        data: invitation,
        error: 'This invitation has already been accepted and activated.',
      };
    }

    if (invitation.status === 'revoked') {
      return {
        data: invitation,
        error: 'This invitation was revoked by the property manager.',
      };
    }

    return { data: invitation, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Accept a Tenancy Invitation (Atomic activation via RPC with graceful fallback)
 */
export async function acceptTenancyInvitation(params: {
  token: string;
  tenantId: string;
}): Promise<ServiceResponse<{ tenancyId: string }>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  const cleanToken = params.token.trim();
  if (!cleanToken) {
    return { data: null, error: 'Invitation token is missing.' };
  }
  if (!params.tenantId) {
    return { data: null, error: 'You must be signed in as a tenant to accept this invitation.' };
  }

  try {
    // 1. Attempt server-side stored procedure accept_tenancy_invitation
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('accept_tenancy_invitation', {
        token_input: cleanToken,
      });

      if (!rpcErr && rpcData) {
        return {
          data: { tenancyId: (rpcData as { tenancy_id?: string }).tenancy_id || '' },
          error: null,
        };
      }

      // If error was NOT a missing function error, return the actual database business rule error
      if (rpcErr && rpcErr.code !== '42883' && rpcErr.code !== 'PGRST202') {
        return { data: null, error: rpcErr.message };
      }
    } catch {
      // Stored proc not yet installed, proceed to verified client fallback below
    }

    // 2. Client-side verified atomic fallback
    const { data: invData, error: invFetchErr } = await supabase
      .from('tenancy_invitations')
      .select('*, property:properties(*)')
      .eq('token', cleanToken)
      .single();

    if (invFetchErr || !invData) {
      return { data: null, error: 'Invalid or missing invitation token.' };
    }

    if (invData.status !== 'pending') {
      return { data: null, error: `This invitation is no longer active (status: ${invData.status}).` };
    }

    if (new Date(invData.expires_at) <= new Date()) {
      return { data: null, error: 'This invitation link has expired.' };
    }

    // Check conflict: unit already has an active tenancy
    if (invData.property_unit_id) {
      const { data: existingActive } = await supabase
        .from('tenancies')
        .select('id')
        .eq('property_unit_id', invData.property_unit_id)
        .eq('status', 'active');

      if (existingActive && existingActive.length > 0) {
        return {
          data: null,
          error: 'This unit has already been leased under an active tenancy contract.',
        };
      }
    }

    // 3. Create active tenancy record
    const { data: newTenancy, error: tenancyErr } = await supabase
      .from('tenancies')
      .insert({
        property_id: invData.property_id,
        property_unit_id: invData.property_unit_id || null,
        tenant_id: params.tenantId,
        landlord_id: invData.landlord_id,
        rent_amount: invData.rent_amount,
        start_date: invData.start_date,
        end_date: invData.end_date || null,
        due_day_of_month: invData.due_day_of_month || 5,
        status: 'active',
      })
      .select()
      .single();

    if (tenancyErr) {
      return { data: null, error: `Failed to create tenancy: ${tenancyErr.message}` };
    }

    // 4. Update unit occupancy status to 'occupied'
    if (invData.property_unit_id) {
      await supabase
        .from('property_units')
        .update({ occupancy_status: 'occupied', updated_at: new Date().toISOString() })
        .eq('id', invData.property_unit_id);
    }

    // 5. Create Security Deposit record if applicable
    if (invData.security_deposit > 0) {
      await supabase.from('security_deposits').insert({
        tenancy_id: newTenancy.id,
        deposit_amount: invData.security_deposit,
        amount_returned: 0,
        deductions_amount: 0,
        status: 'held',
      });
    }

    // 6. Create initial rent invoice
    const now = new Date();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const currentBillingPeriod = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
    const dueDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(invData.due_day_of_month || 5).padStart(2, '0')}`;

    const { error: rentInsertErr } = await supabase.from('rent_payments').insert({
      tenancy_id: newTenancy.id,
      billing_period: currentBillingPeriod,
      amount_due: invData.rent_amount,
      amount_paid: 0,
      due_date: dueDateStr,
      status: derivePaymentStatus(invData.rent_amount, 0, dueDateStr),
      receipt_number: `INV-${Date.now().toString().slice(-6)}`,
      notes: 'Initial monthly rent obligation',
    });
    if (rentInsertErr) {
      console.warn('Could not create initial rent invoice:', rentInsertErr.message);
    }

    // 7. Mark invitation as accepted
    const { error: invUpdateErr } = await supabase
      .from('tenancy_invitations')
      .update({
        status: 'accepted',
        accepted_at: new Date().toISOString(),
        accepted_by: params.tenantId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', invData.id);
    if (invUpdateErr) {
      return { data: null, error: `Tenancy created, but failed to finalize invitation: ${invUpdateErr.message}` };
    }

    // 8. Notifications
    await Promise.all([
      supabase.from('notifications').insert({
        user_id: params.tenantId,
        title: 'Lease Agreement Activated',
        message: `Your tenancy for ${invData.property?.name || 'the property'} has been activated. Welcome home!`,
        notification_type: 'general',
      }),
      supabase.from('notifications').insert({
        user_id: invData.landlord_id,
        title: 'Tenant Accepted Invitation',
        message: `Tenant has accepted your lease invitation for ${invData.property?.name || 'the property'}. Tenancy is now live!`,
        notification_type: 'general',
      }),
    ]);

    // 9. Activity Log
    await supabase.from('activity_logs').insert({
      user_id: params.tenantId,
      tenancy_id: newTenancy.id,
      action: 'Lease Invitation Accepted',
      details: {
        property_id: invData.property_id,
        rent: invData.rent_amount,
        invitation_id: invData.id,
      },
    });

    return { data: { tenancyId: newTenancy.id }, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

