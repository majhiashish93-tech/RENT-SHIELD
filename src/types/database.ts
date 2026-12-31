import type { UserProfile } from './index';

export type PropertyType = '1BHK' | '2BHK' | '3BHK' | '4BHK+' | 'Studio' | 'Villa' | 'Commercial';
export type OccupancyStatus = 'vacant' | 'occupied' | 'maintenance';

export interface PropertyUnit {
  id: string;
  property_id: string;
  unit_number: string;
  bedrooms?: number;
  bathrooms?: number;
  monthly_rent: number;
  occupancy_status: OccupancyStatus;
  created_at?: string;
  updated_at?: string;
  property?: Property;
  active_tenancy?: Tenancy;
}

export interface Property {
  id: string;
  landlord_id: string;
  name: string;
  unit_number?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  property_type: PropertyType;
  monthly_rent?: number;
  security_deposit?: number;
  description?: string;
  is_archived?: boolean;
  created_at?: string;
  updated_at?: string;
  landlord?: UserProfile;
  units?: PropertyUnit[];
}

export type TenancyStatus = 'active' | 'pending' | 'expired' | 'terminated';

export interface Tenancy {
  id: string;
  property_id: string;
  property_unit_id?: string;
  tenant_id: string;
  landlord_id: string;
  rent_amount: number;
  start_date: string;
  end_date?: string;
  due_day_of_month: number;
  status: TenancyStatus;
  created_at?: string;
  updated_at?: string;
  property?: Property;
  unit?: PropertyUnit;
  landlord?: UserProfile;
  tenant?: UserProfile;
}

export type PaymentMethod = 
  | 'UPI' 
  | 'NetBanking' 
  | 'Credit/Debit Card' 
  | 'Cash' 
  | 'Cheque' 
  | 'Split UPI Settlement';

export type PaymentStatus = 'paid' | 'pending' | 'overdue' | 'partially_paid';

export interface RentPaymentTransaction {
  id: string;
  rent_payment_id: string;
  tenancy_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_date: string;
  transaction_ref?: string;
  receipt_number: string;
  recorded_by: string;
  notes?: string;
  is_reversal: boolean;
  reversal_reason?: string;
  reversed_at?: string;
  reversed_by?: string;
  created_at: string;
}

export interface RentPayment {
  id: string;
  tenancy_id: string;
  billing_period: string;
  amount_due: number;
  amount_paid: number;
  due_date: string;
  payment_date?: string;
  payment_method?: PaymentMethod;
  transaction_ref?: string;
  receipt_number?: string;
  status: PaymentStatus;
  notes?: string;
  created_at?: string;
  updated_at?: string;
  transactions?: RentPaymentTransaction[];
}

export type UtilityType = 'electricity' | 'water' | 'maintenance' | 'piped_gas' | 'internet' | 'other';
export type UtilityStatus = 'paid' | 'pending' | 'overdue' | 'partially_paid';

export interface UtilityPaymentTransaction {
  id: string;
  utility_bill_id: string;
  tenancy_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_date: string;
  transaction_ref?: string;
  receipt_number: string;
  recorded_by: string;
  notes?: string;
  is_reversal: boolean;
  reversal_reason?: string;
  reversed_at?: string;
  reversed_by?: string;
  created_at: string;
}

export interface UtilityBill {
  id: string;
  tenancy_id: string;
  utility_type: UtilityType;
  provider_name?: string;
  billing_period: string;
  amount: number;
  amount_paid?: number;
  due_date: string;
  status: UtilityStatus;
  payment_date?: string;
  payment_ref?: string;
  created_at?: string;
  updated_at?: string;
  transactions?: UtilityPaymentTransaction[];
}

export interface DepositDeduction {
  reason: string;
  amount: number;
  date: string;
  recorded_by?: string;
}

export type DepositStatus = 'held' | 'partially_returned' | 'fully_refunded' | 'disputed';
export type DepositTransactionType = 'deposit_received' | 'deduction' | 'refund';

export interface SecurityDepositTransaction {
  id: string;
  security_deposit_id: string;
  tenancy_id: string;
  transaction_type: DepositTransactionType;
  amount: number;
  reason?: string;
  payment_method?: string;
  transaction_ref?: string;
  recorded_by: string;
  created_at: string;
}

export interface SecurityDeposit {
  id: string;
  tenancy_id: string;
  deposit_amount: number;
  amount_returned: number;
  deductions_amount: number;
  deduction_records: DepositDeduction[];
  status: DepositStatus;
  bank_guarantee_ref?: string;
  created_at?: string;
  updated_at?: string;
  transactions?: SecurityDepositTransaction[];
}

export type DbDocumentType = 
  | 'lease_agreement' 
  | 'rent_receipt' 
  | 'id_verification' 
  | 'move_in_inspection' 
  | 'utility_bill' 
  | 'other';

export interface DbRentalDocument {
  id: string;
  tenancy_id: string;
  property_id?: string | null;
  uploaded_by?: string | null;
  name: string;
  original_filename?: string | null;
  document_type: DbDocumentType;
  storage_path: string;
  mime_type?: string | null;
  file_size?: string;
  file_size_bytes?: number | null;
  notes?: string | null;
  metadata?: Record<string, unknown>;
  is_verified: boolean;
  is_archived?: boolean;
  archived_at?: string | null;
  archived_by?: string | null;
  upload_date: string;
}

export type TicketCategory = 
  | 'Plumbing' 
  | 'Electrical' 
  | 'Water' 
  | 'Cleaning' 
  | 'Structural Damage' 
  | 'Security' 
  | 'Appliance' 
  | 'HVAC' 
  | 'General' 
  | 'Other';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TicketStatus = 'Submitted' | 'Reported' | 'In Progress' | 'Resolved' | 'Reopened';

export interface TicketHistoryItem {
  id: string;
  ticket_id: string;
  previous_status?: string | null;
  new_status: TicketStatus;
  changed_by?: string | null;
  notes?: string | null;
  created_at: string;
  changed_by_profile?: UserProfile | null;
}

export interface TicketMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_role: 'tenant' | 'landlord' | 'admin';
  message: string;
  attachment_path?: string | null;
  attachment_name?: string | null;
  attachment_url?: string | null;
  created_at: string;
  sender_profile?: UserProfile | null;
}

export interface DbMaintenanceTicket {
  id: string;
  tenancy_id: string;
  ticket_number: string;
  title: string;
  description?: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  reported_date: string;
  estimated_resolution?: string;
  photos_count: number;
  attachment_path?: string | null;
  attachment_name?: string | null;
  attachment_url?: string | null;
  resolution_notes?: string | null;
  resolved_at?: string | null;
  reopened_at?: string | null;
  reopened_reason?: string | null;
  created_at?: string;
  updated_at?: string;
  tenancy?: Tenancy;
  history?: TicketHistoryItem[];
  messages?: TicketMessage[];
}

export type NotificationType = 
  | 'rent_due' 
  | 'rent_overdue'
  | 'utility_due'
  | 'utility_overdue'
  | 'payment_received' 
  | 'maintenance_update' 
  | 'document_uploaded' 
  | 'tenancy_update'
  | 'general';

export interface NotificationItem {
  id: string;
  user_id: string;
  tenancy_id?: string | null;
  title: string;
  message: string;
  notification_type: NotificationType;
  link_tab?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  read_status: boolean;
  read_at?: string | null;
  dedupe_key?: string | null;
  created_at: string;
}

export interface ReminderRunSummary {
  success: boolean;
  created: number;
  skipped_paid: number;
  skipped_duplicate: number;
  failed: number;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  tenancy_id?: string;
  action: string;
  details?: Record<string, unknown>;
  created_at: string;
}

export interface TenantDashboardData {
  tenancy: Tenancy | null;
  property: Property | null;
  landlord: UserProfile | null;
  rentPayments: RentPayment[];
  paymentTransactions: RentPaymentTransaction[];
  utilityBills: UtilityBill[];
  utilityTransactions: UtilityPaymentTransaction[];
  securityDeposit: SecurityDeposit | null;
  depositTransactions: SecurityDepositTransaction[];
  documents: DbRentalDocument[];
  tickets: DbMaintenanceTicket[];
  notifications: NotificationItem[];
  activities: ActivityLog[];
}

export interface LandlordStats {
  totalCollectedCurrentMonth: number;
  totalOutstandingCurrentMonth: number;
  totalRentDueCurrentMonth: number;
  totalOverdueAmount: number;
  overdueCount: number;
  totalUtilitiesPending: number;
  totalSecurityDeposits: number;
  totalDepositsHeld: number;
  totalDepositsDeducted: number;
  totalDepositsRefunded: number;
  occupancyRate: number;
  totalProperties: number;
  totalUnits: number;
  occupiedUnits: number;
  activeTicketsCount: number;
}

export type InvitationStatus = 'pending' | 'accepted' | 'expired' | 'revoked';

export interface TenancyInvitation {
  id: string;
  landlord_id: string;
  property_id: string;
  property_unit_id?: string;
  tenant_email: string;
  token: string;
  token_hash?: string;
  rent_amount: number;
  security_deposit: number;
  due_day_of_month: number;
  start_date: string;
  end_date?: string;
  status: InvitationStatus;
  expires_at: string;
  accepted_at?: string;
  accepted_by?: string;
  created_at: string;
  updated_at?: string;
  property?: Property;
  unit?: PropertyUnit;
  landlord?: UserProfile;
}

export interface LandlordDashboardData {
  properties: Property[];
  units: PropertyUnit[];
  tenancies: Tenancy[];
  invitations: TenancyInvitation[];
  payments: RentPayment[];
  paymentTransactions: RentPaymentTransaction[];
  utilityBills: UtilityBill[];
  utilityTransactions: UtilityPaymentTransaction[];
  securityDeposits: SecurityDeposit[];
  depositTransactions: SecurityDepositTransaction[];
  tickets: DbMaintenanceTicket[];
  documents: DbRentalDocument[];
  notifications: NotificationItem[];
  activities: ActivityLog[];
  stats: LandlordStats;
}


