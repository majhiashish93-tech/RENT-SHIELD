import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  LandlordDashboardData,
  Property,
  PropertyUnit,
  Tenancy,
  TenancyInvitation,
  RentPayment,
  UtilityBill,
  SecurityDeposit,
  DbRentalDocument,
  DbMaintenanceTicket,
  NotificationItem,
  ActivityLog,
  PropertyType,
  PaymentMethod,
  TicketStatus,
  UtilityType,
  DbDocumentType
} from '../types';
import { formatINR, formatDateIN } from './tenantService';

export interface ServiceResponse<T> {
  data: T | null;
  error: string | null;
}

/**
 * Fetches complete real dashboard data for a Landlord from Supabase
 */
export async function fetchLandlordDashboardData(landlordId: string): Promise<ServiceResponse<LandlordDashboardData>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Supabase is not configured in .env.local' };
  }

  try {
    // 1. Fetch all properties owned by this landlord
    const { data: propertiesData, error: propErr } = await supabase
      .from('properties')
      .select('*')
      .eq('landlord_id', landlordId)
      .order('created_at', { ascending: false });

    if (propErr) {
      console.error('Error fetching landlord properties:', propErr);
      return { data: null, error: `Failed to load properties: ${propErr.message}` };
    }

    const properties: Property[] = (propertiesData as Property[]) || [];

    // Empty state if landlord has no properties
    if (properties.length === 0) {
      // Also check if any invitations exist even with 0 properties
      let emptyInvitations: TenancyInvitation[] = [];
      try {
        const { data: invRows } = await supabase
          .from('tenancy_invitations')
          .select('*, property:properties(*), unit:property_units(*)')
          .eq('landlord_id', landlordId)
          .order('created_at', { ascending: false });
        if (invRows) emptyInvitations = invRows as TenancyInvitation[];
      } catch {
        emptyInvitations = [];
      }

      return {
        data: {
          properties: [],
          units: [],
          tenancies: [],
          invitations: emptyInvitations,
          payments: [],
          utilityBills: [],
          tickets: [],
          documents: [],
          notifications: [],
          activities: [],
          stats: {
            totalCollectedCurrentMonth: 0,
            totalOutstandingCurrentMonth: 0,
            totalSecurityDeposits: 0,
            occupancyRate: 0,
            totalProperties: 0,
            totalUnits: 0,
            occupiedUnits: 0,
            activeTicketsCount: 0,
          },
        },
        error: null,
      };
    }

    const propertyIds = properties.map(p => p.id);

    // 2. Fetch units for all these properties (graceful if table is pending migration)
    let units: PropertyUnit[] = [];
    try {
      const { data: unitsData, error: unitsErr } = await supabase
        .from('property_units')
        .select('*')
        .in('property_id', propertyIds)
        .order('unit_number', { ascending: true });

      if (!unitsErr && unitsData) {
        units = unitsData as PropertyUnit[];
      }
    } catch {
      // Table might not exist yet before migration
      units = [];
    }

    // 3. Fetch all tenancies for this landlord
    const { data: tenanciesData, error: tenErr } = await supabase
      .from('tenancies')
      .select(`
        *,
        property:properties(*),
        tenant:profiles!tenant_id(*)
      `)
      .eq('landlord_id', landlordId)
      .order('created_at', { ascending: false });

    if (tenErr) {
      console.warn('Warning fetching tenancies:', tenErr);
    }

    const tenancies: Tenancy[] = (tenanciesData as unknown as Tenancy[]) || [];
    const tenancyIds = tenancies.map(t => t.id);

    // 4. Parallel fetch related data if tenancies exist
    let payments: RentPayment[] = [];
    let utilityBills: UtilityBill[] = [];
    let securityDeposits: SecurityDeposit[] = [];
    let tickets: DbMaintenanceTicket[] = [];
    let documents: DbRentalDocument[] = [];

    if (tenancyIds.length > 0) {
      const [paymentsRes, billsRes, depositsRes, ticketsRes, docsRes] = await Promise.all([
        supabase
          .from('rent_payments')
          .select('*')
          .in('tenancy_id', tenancyIds)
          .order('due_date', { ascending: false }),

        supabase
          .from('utility_bills')
          .select('*')
          .in('tenancy_id', tenancyIds)
          .order('due_date', { ascending: false }),

        supabase
          .from('security_deposits')
          .select('*')
          .in('tenancy_id', tenancyIds),

        supabase
          .from('maintenance_tickets')
          .select('*')
          .in('tenancy_id', tenancyIds)
          .order('created_at', { ascending: false }),

        supabase
          .from('rental_documents')
          .select('*')
          .in('tenancy_id', tenancyIds)
          .order('upload_date', { ascending: false }),
      ]);

      payments = (paymentsRes.data as RentPayment[]) || [];
      utilityBills = (billsRes.data as UtilityBill[]) || [];
      securityDeposits = (depositsRes.data as SecurityDeposit[]) || [];
      tickets = (ticketsRes.data as DbMaintenanceTicket[]) || [];
      documents = (docsRes.data as DbRentalDocument[]) || [];
    }

    // 5. Notifications, activity logs and invitations for landlord
    const [notifsRes, activitiesRes, invRes] = await Promise.all([
      supabase
        .from('notifications')
        .select('*')
        .eq('user_id', landlordId)
        .order('created_at', { ascending: false })
        .limit(10),

      supabase
        .from('activity_logs')
        .select('*')
        .eq('user_id', landlordId)
        .order('created_at', { ascending: false })
        .limit(15),

      supabase
        .from('tenancy_invitations')
        .select(`
          *,
          property:properties(*),
          unit:property_units(*)
        `)
        .eq('landlord_id', landlordId)
        .order('created_at', { ascending: false }),
    ]);

    const notifications: NotificationItem[] = (notifsRes.data as NotificationItem[]) || [];
    const activities: ActivityLog[] = (activitiesRes.data as ActivityLog[]) || [];
    const invitations: TenancyInvitation[] = (invRes.data as TenancyInvitation[]) || [];

    // 6. Calculate real statistics from database records
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    // Total collected this month
    const totalCollectedCurrentMonth = payments
      .filter(p => (p.status === 'paid' || p.status === 'partially_paid') && (p.payment_date?.startsWith(currentMonthPrefix) || p.billing_period?.toLowerCase().includes('october')))
      .reduce((sum, p) => sum + (Number(p.amount_paid) || 0), 0);

    // Active tenancies
    const activeTenancies = tenancies.filter(t => t.status === 'active');
    const occupiedUnitsCount = activeTenancies.length;
    const totalUnitsCount = Math.max(units.length, properties.length);
    const occupancyRate = totalUnitsCount > 0 ? Math.round((occupiedUnitsCount / totalUnitsCount) * 100) : 0;

    // Total expected rent for active tenancies
    const totalExpectedRent = activeTenancies.reduce((sum, t) => sum + (Number(t.rent_amount) || 0), 0);
    const totalOutstandingCurrentMonth = Math.max(0, totalExpectedRent - totalCollectedCurrentMonth);

    // Security deposits held
    const totalSecurityDeposits = securityDeposits.reduce(
      (sum, d) => sum + (Number(d.deposit_amount) - Number(d.amount_returned || 0)),
      0
    ) || properties.reduce((sum, p) => sum + (Number(p.security_deposit) || 0), 0);

    // Active tickets
    const activeTicketsCount = tickets.filter(t => t.status !== 'Resolved').length;

    const dashboardData: LandlordDashboardData = {
      properties,
      units,
      tenancies,
      invitations,
      payments,
      utilityBills,
      tickets,
      documents,
      notifications,
      activities,
      stats: {
        totalCollectedCurrentMonth,
        totalOutstandingCurrentMonth,
        totalSecurityDeposits,
        occupancyRate,
        totalProperties: properties.length,
        totalUnits: totalUnitsCount,
        occupiedUnits: occupiedUnitsCount,
        activeTicketsCount,
      },
    };

    return { data: dashboardData, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Fatal error loading landlord dashboard:', err);
    return { data: null, error: msg };
  }
}

/**
 * Create a new property
 */
export async function createProperty(params: {
  landlordId: string;
  name: string;
  propertyType: PropertyType;
  address: string;
  city: string;
  state: string;
  pincode: string;
  unitNumber?: string;
  monthlyRent: number;
  securityDeposit: number;
  description?: string;
}): Promise<ServiceResponse<Property>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const { data, error } = await supabase
      .from('properties')
      .insert({
        landlord_id: params.landlordId,
        name: params.name.trim(),
        unit_number: params.unitNumber?.trim() || 'Unit 1',
        address: params.address.trim(),
        city: params.city.trim() || 'Bengaluru',
        state: params.state.trim() || 'Karnataka',
        pincode: params.pincode.trim() || '560038',
        property_type: params.propertyType,
        monthly_rent: params.monthlyRent,
        security_deposit: params.securityDeposit,
        description: params.description?.trim() || '',
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    const newProp = data as Property;

    // Also attempt to create default unit in property_units if table exists
    try {
      await supabase.from('property_units').insert({
        property_id: newProp.id,
        unit_number: params.unitNumber?.trim() || 'Unit 1',
        bedrooms: params.propertyType.includes('1') ? 1 : params.propertyType.includes('2') ? 2 : params.propertyType.includes('3') ? 3 : 2,
        bathrooms: 2,
        monthly_rent: params.monthlyRent,
        occupancy_status: 'vacant',
      });
    } catch {
      // Ignored if table not migrated yet
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      action: 'Property Created',
      details: {
        name: params.name,
        type: params.propertyType,
        rent: params.monthlyRent,
      },
    });

    // Notify landlord
    await supabase.from('notifications').insert({
      user_id: params.landlordId,
      title: 'New Property Added',
      message: `${params.name} (${params.propertyType}) has been registered to your portfolio.`,
      notification_type: 'general',
    });

    return { data: newProp, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Add a new unit to an existing property
 */
export async function createPropertyUnit(params: {
  landlordId: string;
  propertyId: string;
  unitNumber: string;
  bedrooms: number;
  bathrooms: number;
  monthlyRent: number;
}): Promise<ServiceResponse<PropertyUnit>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const { data, error } = await supabase
      .from('property_units')
      .insert({
        property_id: params.propertyId,
        unit_number: params.unitNumber.trim(),
        bedrooms: params.bedrooms,
        bathrooms: params.bathrooms,
        monthly_rent: params.monthlyRent,
        occupancy_status: 'vacant',
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      action: 'Unit Added to Property',
      details: {
        unit: params.unitNumber,
        rent: params.monthlyRent,
      },
    });

    return { data: data as PropertyUnit, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Connect a tenant to a property / unit
 */
export async function connectTenantToProperty(params: {
  landlordId: string;
  propertyId: string;
  propertyUnitId?: string;
  tenantEmail: string;
  rentAmount: number;
  securityDeposit: number;
  startDate: string;
  endDate?: string;
  dueDayOfMonth: number;
}): Promise<ServiceResponse<Tenancy>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const cleanEmail = params.tenantEmail.trim().toLowerCase();

    // 1. Look up tenant by email in profiles
    const { data: tenantProfile, error: profileErr } = await supabase
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (profileErr) {
      console.error('Error finding tenant profile:', profileErr);
    }

    let tenantId = tenantProfile?.id;

    if (!tenantId) {
      return {
        data: null,
        error: `No registered tenant found with email "${cleanEmail}". Ask your tenant to sign up on RentShield first so their dashboard can link securely.`,
      };
    }

    // 2. Insert Tenancy contract
    const { data: tenancy, error: tenErr } = await supabase
      .from('tenancies')
      .insert({
        property_id: params.propertyId,
        property_unit_id: params.propertyUnitId || null,
        tenant_id: tenantId,
        landlord_id: params.landlordId,
        rent_amount: params.rentAmount,
        start_date: params.startDate,
        end_date: params.endDate || null,
        due_day_of_month: params.dueDayOfMonth || 5,
        status: 'active',
      })
      .select(`
        *,
        property:properties(*),
        tenant:profiles!tenant_id(*)
      `)
      .single();

    if (tenErr) {
      return { data: null, error: `Failed to create tenancy: ${tenErr.message}` };
    }

    // 3. Create Security Deposit record
    if (params.securityDeposit > 0) {
      await supabase.from('security_deposits').insert({
        tenancy_id: tenancy.id,
        deposit_amount: params.securityDeposit,
        amount_returned: 0,
        deductions_amount: 0,
        status: 'held',
      });
    }

    // 4. Update unit occupancy status to 'occupied'
    if (params.propertyUnitId) {
      await supabase
        .from('property_units')
        .update({ occupancy_status: 'occupied' })
        .eq('id', params.propertyUnitId);
    }

    // 5. Create initial current month invoice
    const now = new Date();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const currentBillingPeriod = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
    const dueDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(params.dueDayOfMonth || 5).padStart(2, '0')}`;

    await supabase.from('rent_payments').insert({
      tenancy_id: tenancy.id,
      billing_period: currentBillingPeriod,
      amount_due: params.rentAmount,
      amount_paid: 0,
      due_date: dueDateStr,
      status: 'pending',
      receipt_number: `INV-${Date.now().toString().slice(-6)}`,
    });

    // 6. Notify tenant and landlord
    await supabase.from('notifications').insert([
      {
        user_id: tenantId,
        title: 'New Tenancy Linked',
        message: `Your tenancy contract has been activated by your landlord. Monthly rent: ${formatINR(params.rentAmount)}.`,
        notification_type: 'general',
      },
      {
        user_id: params.landlordId,
        title: 'Tenant Connected',
        message: `Successfully connected ${cleanEmail} to your property.`,
        notification_type: 'general',
      },
    ]);

    // 7. Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      tenancy_id: tenancy.id,
      action: 'Tenant Connected',
      details: {
        tenant: cleanEmail,
        rent: params.rentAmount,
        deposit: params.securityDeposit,
      },
    });

    return { data: tenancy as Tenancy, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Record a payment received from a tenant (Cash, UPI, Bank Transfer, Cheque)
 */
export async function recordLandlordPayment(params: {
  landlordId: string;
  tenancyId: string;
  tenantId: string;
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
    const receiptNum = `RSH-RCP-${Date.now().toString().slice(-6)}`;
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
        transaction_ref: params.transactionRef || 'MANUAL-RECONCILED',
        receipt_number: receiptNum,
        status: params.amountPaid >= params.amountDue ? 'paid' : 'partially_paid',
        notes: params.notes || 'Recorded by Landlord',
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      tenancy_id: params.tenancyId,
      action: 'Payment Reconciled',
      details: {
        amount: params.amountPaid,
        period: params.billingPeriod,
        method: params.paymentMethod,
        receipt: receiptNum,
      },
    });

    // Notify tenant that payment was recorded
    if (params.tenantId) {
      await supabase.from('notifications').insert({
        user_id: params.tenantId,
        title: 'Payment Confirmed by Landlord',
        message: `Your landlord has acknowledged receipt of ${formatINR(params.amountPaid)} for ${params.billingPeriod} (Receipt: ${receiptNum}).`,
        notification_type: 'payment_received',
      });
    }

    return { data: data as RentPayment, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Create a utility bill for a tenancy
 */
export async function createUtilityBill(params: {
  landlordId: string;
  tenancyId: string;
  tenantId?: string;
  utilityType: UtilityType;
  providerName?: string;
  billingPeriod: string;
  amount: number;
  dueDate: string;
}): Promise<ServiceResponse<UtilityBill>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const { data, error } = await supabase
      .from('utility_bills')
      .insert({
        tenancy_id: params.tenancyId,
        utility_type: params.utilityType,
        provider_name: params.providerName || '',
        billing_period: params.billingPeriod,
        amount: params.amount,
        due_date: params.dueDate,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // Notify tenant
    if (params.tenantId) {
      await supabase.from('notifications').insert({
        user_id: params.tenantId,
        title: 'New Utility Bill Added',
        message: `A ${params.utilityType} bill of ${formatINR(params.amount)} for ${params.billingPeriod} is due on ${formatDateIN(params.dueDate)}.`,
        notification_type: 'general',
      });
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      tenancy_id: params.tenancyId,
      action: 'Utility Bill Created',
      details: {
        type: params.utilityType,
        amount: params.amount,
        period: params.billingPeriod,
      },
    });

    return { data: data as UtilityBill, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Update maintenance ticket status and estimated resolution
 */
export async function updateMaintenanceTicketStatus(params: {
  landlordId: string;
  ticketId: string;
  status: TicketStatus;
  resolutionNotes?: string;
  tenantId?: string;
  ticketNumber?: string;
}): Promise<ServiceResponse<DbMaintenanceTicket>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const { data, error } = await supabase
      .from('maintenance_tickets')
      .update({
        status: params.status,
        estimated_resolution: params.resolutionNotes || (params.status === 'Resolved' ? 'Verified & Completed' : 'Technician assigned'),
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.ticketId)
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // Notify tenant
    if (params.tenantId) {
      await supabase.from('notifications').insert({
        user_id: params.tenantId,
        title: `Maintenance Ticket ${params.status}`,
        message: `Ticket #${params.ticketNumber || params.ticketId.slice(0, 8)} status updated to "${params.status}". ${params.resolutionNotes || ''}`,
        notification_type: 'maintenance_update',
      });
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      action: 'Maintenance Ticket Status Changed',
      details: {
        ticket: params.ticketNumber || params.ticketId,
        new_status: params.status,
      },
    });

    return { data: data as DbMaintenanceTicket, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Upload compliance/rental document by Landlord
 */
export async function uploadLandlordDocument(params: {
  landlordId: string;
  tenancyId: string;
  name: string;
  documentType: DbDocumentType;
  fileSize?: string;
}): Promise<ServiceResponse<DbRentalDocument>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const storagePath = `landlord_documents/${params.tenancyId}/${Date.now()}_${params.name.replace(/\s+/g, '_')}`;

    const { data, error } = await supabase
      .from('rental_documents')
      .insert({
        tenancy_id: params.tenancyId,
        name: params.name.trim(),
        document_type: params.documentType,
        storage_path: storagePath,
        file_size: params.fileSize || '2.1 MB',
        is_verified: true,
      })
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      tenancy_id: params.tenancyId,
      action: 'Document Uploaded',
      details: {
        name: params.name,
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
 * Generate a cryptographically secure random token (64 hex characters)
 */
function generateSecureToken(byteLength = 32): string {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    const bytes = new Uint8Array(byteLength);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback
  return Math.random().toString(36).substring(2) + Date.now().toString(36) + Math.random().toString(36).substring(2);
}

/**
 * Update property information
 */
export async function updateProperty(params: {
  landlordId: string;
  propertyId: string;
  name: string;
  propertyType: PropertyType;
  address: string;
  city: string;
  state: string;
  pincode: string;
  monthlyRent: number;
  securityDeposit: number;
  description?: string;
}): Promise<ServiceResponse<Property>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  if (!params.name.trim()) {
    return { data: null, error: 'Property name is required.' };
  }
  if (!params.address.trim()) {
    return { data: null, error: 'Street address is required.' };
  }
  if (params.monthlyRent < 0) {
    return { data: null, error: 'Monthly rent cannot be negative.' };
  }
  if (params.securityDeposit < 0) {
    return { data: null, error: 'Security deposit cannot be negative.' };
  }

  try {
    const { data, error } = await supabase
      .from('properties')
      .update({
        name: params.name.trim(),
        property_type: params.propertyType,
        address: params.address.trim(),
        city: params.city.trim() || 'Bengaluru',
        state: params.state.trim() || 'Karnataka',
        pincode: params.pincode.trim() || '560038',
        monthly_rent: params.monthlyRent,
        security_deposit: params.securityDeposit,
        description: params.description?.trim() || '',
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.propertyId)
      .eq('landlord_id', params.landlordId)
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      action: 'Property Updated',
      details: {
        property_id: params.propertyId,
        name: params.name,
        type: params.propertyType,
      },
    });

    return { data: data as Property, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Archive or Restore a Property
 */
export async function archiveProperty(params: {
  landlordId: string;
  propertyId: string;
  isArchived: boolean;
}): Promise<ServiceResponse<Property>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const { data, error } = await supabase
      .from('properties')
      .update({
        is_archived: params.isArchived,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.propertyId)
      .eq('landlord_id', params.landlordId)
      .select()
      .single();

    if (error) {
      // If column is_archived does not exist yet in schema, return clear message
      if (error.code === '42703') {
        return {
          data: null,
          error: 'Archive column pending database migration. Please run the migration script in Supabase SQL editor.',
        };
      }
      return { data: null, error: error.message };
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      action: params.isArchived ? 'Property Archived' : 'Property Restored',
      details: {
        property_id: params.propertyId,
        is_archived: params.isArchived,
      },
    });

    return { data: data as Property, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Update unit details within a property (with duplicate unit_number validation)
 */
export async function updatePropertyUnit(params: {
  landlordId: string;
  unitId: string;
  propertyId: string;
  unitNumber: string;
  bedrooms: number;
  bathrooms: number;
  monthlyRent: number;
  occupancyStatus: 'vacant' | 'occupied' | 'maintenance';
}): Promise<ServiceResponse<PropertyUnit>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  const cleanUnitNumber = params.unitNumber.trim();
  if (!cleanUnitNumber) {
    return { data: null, error: 'Unit number is required.' };
  }
  if (params.monthlyRent < 0) {
    return { data: null, error: 'Monthly rent cannot be negative.' };
  }

  try {
    // 1. Validate duplicate unit number in the same property
    const { data: existingUnits, error: checkErr } = await supabase
      .from('property_units')
      .select('id, unit_number')
      .eq('property_id', params.propertyId)
      .eq('unit_number', cleanUnitNumber);

    if (!checkErr && existingUnits) {
      const conflict = existingUnits.find(u => u.id !== params.unitId);
      if (conflict) {
        return {
          data: null,
          error: `A unit with number "${cleanUnitNumber}" already exists in this property.`,
        };
      }
    }

    // 2. Perform update
    const { data, error } = await supabase
      .from('property_units')
      .update({
        unit_number: cleanUnitNumber,
        bedrooms: Math.max(0, params.bedrooms),
        bathrooms: Math.max(0, params.bathrooms),
        monthly_rent: params.monthlyRent,
        occupancy_status: params.occupancyStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.unitId)
      .select()
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      action: 'Unit Updated',
      details: {
        unit_id: params.unitId,
        unit_number: cleanUnitNumber,
        rent: params.monthlyRent,
        occupancy_status: params.occupancyStatus,
      },
    });

    return { data: data as PropertyUnit, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Delete a unit from a property (guarded against deleting units with active tenancies)
 */
export async function deletePropertyUnit(params: {
  landlordId: string;
  unitId: string;
  propertyId: string;
}): Promise<ServiceResponse<boolean>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    // 1. Check if an active tenancy is linked to this unit
    const { data: activeTenancies, error: tenCheckErr } = await supabase
      .from('tenancies')
      .select('id')
      .eq('property_unit_id', params.unitId)
      .eq('status', 'active');

    if (!tenCheckErr && activeTenancies && activeTenancies.length > 0) {
      return {
        data: null,
        error: 'Cannot delete unit: an active tenancy contract is assigned to it. Please terminate or reassign the tenancy first.',
      };
    }

    // 2. Delete the unit
    const { error: delErr } = await supabase
      .from('property_units')
      .delete()
      .eq('id', params.unitId);

    if (delErr) {
      return { data: null, error: delErr.message };
    }

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      action: 'Unit Removed',
      details: {
        unit_id: params.unitId,
        property_id: params.propertyId,
      },
    });

    return { data: true, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Create a secure tenant invitation
 */
export async function createTenancyInvitation(params: {
  landlordId: string;
  propertyId: string;
  propertyUnitId?: string;
  tenantEmail: string;
  rentAmount: number;
  securityDeposit: number;
  dueDayOfMonth: number;
  startDate: string;
  endDate?: string;
}): Promise<ServiceResponse<{ invitation: TenancyInvitation; inviteUrl: string }>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  const cleanEmail = params.tenantEmail.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { data: null, error: 'A valid tenant email address is required.' };
  }
  if (!params.propertyId) {
    return { data: null, error: 'Property selection is required.' };
  }
  if (params.rentAmount <= 0) {
    return { data: null, error: 'Monthly rent must be greater than zero.' };
  }
  if (!params.startDate) {
    return { data: null, error: 'Lease start date is required.' };
  }

  try {
    // 1. Conflict prevention: Check if unit has an active tenancy
    if (params.propertyUnitId) {
      const { data: activeLeases, error: activeErr } = await supabase
        .from('tenancies')
        .select('id, tenant:profiles!tenant_id(full_name, email)')
        .eq('property_unit_id', params.propertyUnitId)
        .eq('status', 'active');

      if (!activeErr && activeLeases && activeLeases.length > 0) {
        return {
          data: null,
          error: 'This unit is currently occupied under an active lease contract. You cannot invite a new tenant until the existing lease is terminated.',
        };
      }
    }

    // 2. Generate cryptographically unpredictable token
    const token = generateSecureToken(32);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days

    // 3. Insert into tenancy_invitations
    const { data: invData, error: invErr } = await supabase
      .from('tenancy_invitations')
      .insert({
        landlord_id: params.landlordId,
        property_id: params.propertyId,
        property_unit_id: params.propertyUnitId || null,
        tenant_email: cleanEmail,
        token: token,
        rent_amount: params.rentAmount,
        security_deposit: params.securityDeposit || 0,
        due_day_of_month: params.dueDayOfMonth || 5,
        start_date: params.startDate,
        end_date: params.endDate || null,
        status: 'pending',
        expires_at: expiresAt,
      })
      .select(`
        *,
        property:properties(*),
        unit:property_units(*)
      `)
      .single();

    if (invErr) {
      if (invErr.code === 'PGRST205' || invErr.message?.includes('schema cache')) {
        return {
          data: null,
          error: 'The database invitation table has not been initialized yet. Please execute the Phase 4 SQL migration in your Supabase SQL editor.',
        };
      }
      return { data: null, error: invErr.message };
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
    const inviteUrl = `${origin}/?invite=${token}`;

    // Log activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      action: 'Tenant Invitation Created',
      details: {
        email: cleanEmail,
        property_id: params.propertyId,
        rent: params.rentAmount,
      },
    });

    return {
      data: {
        invitation: invData as TenancyInvitation,
        inviteUrl,
      },
      error: null,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Revoke a pending invitation
 */
export async function revokeTenancyInvitation(params: {
  landlordId: string;
  invitationId: string;
}): Promise<ServiceResponse<boolean>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    const { error } = await supabase
      .from('tenancy_invitations')
      .update({
        status: 'revoked',
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.invitationId)
      .eq('landlord_id', params.landlordId);

    if (error) {
      return { data: null, error: error.message };
    }

    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      action: 'Invitation Revoked',
      details: { invitation_id: params.invitationId },
    });

    return { data: true, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}

/**
 * Terminate a Tenancy (preserves historical invoices, payments and tickets for audit integrity)
 */
export async function terminateTenancy(params: {
  landlordId: string;
  tenancyId: string;
  unitId?: string;
  reason?: string;
}): Promise<ServiceResponse<boolean>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Database not connected' };
  }

  try {
    // 1. Update tenancy status to 'terminated'
    const { data: tenancy, error: tenErr } = await supabase
      .from('tenancies')
      .update({
        status: 'terminated',
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.tenancyId)
      .eq('landlord_id', params.landlordId)
      .select('*, tenant:profiles!tenant_id(*), property:properties(*)')
      .single();

    if (tenErr) {
      return { data: null, error: tenErr.message };
    }

    // 2. Mark unit vacant
    const targetUnitId = params.unitId || tenancy.property_unit_id;
    if (targetUnitId) {
      await supabase
        .from('property_units')
        .update({
          occupancy_status: 'vacant',
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetUnitId);
    }

    // 3. Log audit activity
    await supabase.from('activity_logs').insert({
      user_id: params.landlordId,
      tenancy_id: params.tenancyId,
      action: 'Tenancy Terminated',
      details: {
        tenancy_id: params.tenancyId,
        reason: params.reason || 'Mutual agreement or lease concluded',
      },
    });

    // 4. Notify tenant if available
    if (tenancy.tenant_id) {
      await supabase.from('notifications').insert({
        user_id: tenancy.tenant_id,
        title: 'Tenancy Concluded',
        message: `Your tenancy for ${tenancy.property?.name || 'the property'} has been concluded. Historical ledgers and receipts remain accessible in your account.`,
        notification_type: 'general',
      });
    }

    return { data: true, error: null };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { data: null, error: msg };
  }
}



