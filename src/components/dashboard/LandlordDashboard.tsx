import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Receipt, 
  Wrench, 
  FileText, 
  CheckCircle2, 
  Clock, 
  LogOut, 
  Sun,
  Moon,
  Sparkles,
  User,
  Users,
  Loader2,
  TrendingUp,
  Plus,
  Zap,
  Eye,
  RefreshCw,
  AlertCircle,
  Building,
  Check,
  CreditCard,
  Search,
  Copy,
  Archive,
  RotateCcw,
  Edit2,
  Trash2,
  UserPlus,
  Link as LinkIcon,
  ShieldAlert,
  History,
  FileSpreadsheet,
  Wallet,
  Printer,
  Paperclip,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import type { 
  RentalDocument,
  LandlordDashboardData,
  Property,
  PropertyUnit,
  Tenancy,
  TenancyInvitation,
  PropertyType,
  PaymentMethod,
  TicketStatus,
  UtilityType,
  DbDocumentType,
  RentRecord,
  RentPayment,
  RentPaymentTransaction,
  UtilityBill
} from '../../types';
import { 
  fetchLandlordDashboardData, 
  createProperty, 
  updateProperty,
  archiveProperty,
  createPropertyUnit, 
  updatePropertyUnit,
  deletePropertyUnit,
  createTenancyInvitation,
  revokeTenancyInvitation,
  terminateTenancy,
  connectTenantToProperty, 
  recordLandlordPayment, 
  createUtilityBill, 
  reversePaymentTransaction,
  recordSecurityDepositDeduction,
  recordSecurityDepositRefund,
  recordLandlordUtilityPayment
} from '../../services/landlordService';
import { updateComplaintStatus } from '../../services/maintenanceService';
import {
  uploadPrivateRentalDocument,
  archiveRentalDocument,
  deleteNonHistoricalDocument,
  isHistoricalDocumentType,
  mapDocTypeToCategory,
} from '../../services/documentNotificationService';
import { NotificationCenter } from './NotificationCenter';
import { formatINR, formatDateIN } from '../../services/tenantService';
import { LandlordEmptyState } from './LandlordEmptyState';
import { CreatePropertyModal } from './CreatePropertyModal';
import { EditPropertyModal } from './EditPropertyModal';
import { PropertyDetailsModal } from './PropertyDetailsModal';
import { AddUnitModal } from './AddUnitModal';
import { EditUnitModal } from './EditUnitModal';
import { CreateInvitationModal } from './CreateInvitationModal';
import { TenancyDetailsModal } from './TenancyDetailsModal';
import { ConnectTenantModal } from './ConnectTenantModal';
import { LandlordRecordPaymentModal } from './LandlordRecordPaymentModal';
import { CreateUtilityInvoiceModal } from './CreateUtilityInvoiceModal';
import { UploadDocumentModal } from './UploadDocumentModal';
import { RecordDepositDeductionModal } from './RecordDepositDeductionModal';
import { RecordDepositRefundModal } from './RecordDepositRefundModal';
import { ReversePaymentModal } from './ReversePaymentModal';
import { PayUtilityBillModal } from './PayUtilityBillModal';
import { ComplaintDetailsModal } from './ComplaintDetailsModal';

interface LandlordDashboardProps {
  onBackToHome: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onViewDocument: (doc: RentalDocument) => void;
  onOpenReceipt?: (record: RentRecord) => void;
}

export const LandlordDashboard: React.FC<LandlordDashboardProps> = ({
  onBackToHome,
  theme,
  onToggleTheme,
  onViewDocument,
  onOpenReceipt,
}) => {
  const { profile, user, signOut, updateProfileName } = useAuth();
  const [activeTab, setActiveTab] = useState<'roll' | 'properties' | 'tickets' | 'tenants' | 'documents' | 'financials' | 'profile'>('roll');
  
  // Real database state
  const [dashboardData, setDashboardData] = useState<LandlordDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Modals state
  const [createPropertyOpen, setCreatePropertyOpen] = useState(false);
  const [editPropertyOpen, setEditPropertyOpen] = useState(false);
  const [selectedPropertyForEdit, setSelectedPropertyForEdit] = useState<Property | null>(null);
  const [propertyDetailsOpen, setPropertyDetailsOpen] = useState(false);
  const [selectedPropertyForDetails, setSelectedPropertyForDetails] = useState<Property | null>(null);
  const [addUnitOpen, setAddUnitOpen] = useState(false);
  const [unitModalTargetProperty, setUnitModalTargetProperty] = useState<Property | null>(null);
  const [editUnitOpen, setEditUnitOpen] = useState(false);
  const [selectedUnitForEdit, setSelectedUnitForEdit] = useState<PropertyUnit | null>(null);
  const [createInvitationOpen, setCreateInvitationOpen] = useState(false);
  const [tenancyDetailsOpen, setTenancyDetailsOpen] = useState(false);
  const [selectedTenancyForDetails, setSelectedTenancyForDetails] = useState<Tenancy | null>(null);

  const [connectTenantOpen, setConnectTenantOpen] = useState(false);
  const [recordPaymentOpen, setRecordPaymentOpen] = useState(false);
  const [createUtilityOpen, setCreateUtilityOpen] = useState(false);
  const [uploadDocOpen, setUploadDocOpen] = useState(false);
  const [editNameOpen, setEditNameOpen] = useState(false);
  const [newName, setNewName] = useState(profile?.full_name || '');
  const [isUpdatingName, setIsUpdatingName] = useState(false);

  // Phase 5: Financial Management state
  const [rollSubTab, setRollSubTab] = useState<'obligations' | 'transactions' | 'utilities'>('obligations');
  const [recordDeductionOpen, setRecordDeductionOpen] = useState(false);
  const [recordRefundOpen, setRecordRefundOpen] = useState(false);
  const [reversePaymentOpen, setReversePaymentOpen] = useState(false);
  const [selectedTransactionForReversal, setSelectedTransactionForReversal] = useState<RentPaymentTransaction | null>(null);
  const [payUtilityModalOpen, setPayUtilityModalOpen] = useState(false);
  const [selectedBillForPayment, setSelectedBillForPayment] = useState<UtilityBill | null>(null);

  // Search & Filter state for Properties
  const [propertySearch, setPropertySearch] = useState('');
  const [propertyTypeFilter, setPropertyTypeFilter] = useState<string>('all');
  const [propertyArchiveFilter, setPropertyArchiveFilter] = useState<'active' | 'archived'>('active');

  // Search & Filter state for Tenants & Invitations
  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantStatusFilter, setTenantStatusFilter] = useState<string>('all');
  const [tenantSubTab, setTenantSubTab] = useState<'leases' | 'invitations'>('leases');
  const [copiedInviteId, setCopiedInviteId] = useState<string | null>(null);

  // Search & Filter state for Maintenance Complaints
  const [ticketDetailsOpen, setTicketDetailsOpen] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | 'Submitted' | 'In Progress' | 'Resolved' | 'Reopened'>('all');
  const [ticketCategoryFilter, setTicketCategoryFilter] = useState<string>('all');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState<string>('all');
  const [ticketPropertyFilter, setTicketPropertyFilter] = useState<string>('all');
  const [ticketSearch, setTicketSearch] = useState<string>('');
  const [docArchiveFilter, setDocArchiveFilter] = useState<'active' | 'archived'>('active');

  // Notifications / Toast
  const [notification, setNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const loadData = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    setLoadError(null);

    const { data, error } = await fetchLandlordDashboardData(user.id);
    if (error) {
      setLoadError(error);
    } else {
      setDashboardData(data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if (!user?.id) return;
    let isCurrent = true;

    fetchLandlordDashboardData(user.id).then(({ data, error }) => {
      if (!isCurrent) return;
      if (error) {
        setLoadError(error);
      } else {
        setDashboardData(data);
      }
      setIsLoading(false);
    });

    return () => {
      isCurrent = false;
    };
  }, [user?.id]);

  // Handlers for Landlord actions
  const handleCreateProperty = async (data: {
    name: string;
    unitNumber: string;
    propertyType: PropertyType;
    address: string;
    city: string;
    state: string;
    pincode: string;
    monthlyRent: number;
    securityDeposit: number;
    description?: string;
  }) => {
    if (!user?.id) return;
    const res = await createProperty({
      landlordId: user.id,
      ...data,
    });
    if (res.error) {
      showToast(`Error creating property: ${res.error}`);
      throw new Error(res.error);
    } else {
      showToast(`Property "${data.name}" added successfully.`);
      await loadData();
    }
  };

  const handleUpdateProperty = async (data: {
    name: string;
    propertyType: PropertyType;
    address: string;
    city: string;
    state: string;
    pincode: string;
    monthlyRent: number;
    securityDeposit: number;
    description?: string;
  }) => {
    if (!user?.id || !selectedPropertyForEdit) return;
    const res = await updateProperty({
      landlordId: user.id,
      propertyId: selectedPropertyForEdit.id,
      ...data,
    });
    if (res.error) {
      showToast(`Error updating property: ${res.error}`);
      throw new Error(res.error);
    } else {
      showToast(`Property "${data.name}" updated successfully.`);
      await loadData();
    }
  };

  const handleToggleArchive = async (propertyId: string, currentArchiveStatus: boolean) => {
    if (!user?.id) return;
    const res = await archiveProperty({
      landlordId: user.id,
      propertyId,
      isArchived: !currentArchiveStatus,
    });
    if (res.error) {
      showToast(res.error);
    } else {
      showToast(currentArchiveStatus ? 'Property restored to active portfolio.' : 'Property moved to archive.');
      await loadData();
    }
  };

  const handleAddUnit = async (data: {
    propertyId: string;
    unitNumber: string;
    bedrooms: number;
    bathrooms: number;
    monthlyRent: number;
  }) => {
    if (!user?.id) return;
    const res = await createPropertyUnit({
      landlordId: user.id,
      ...data,
    });
    if (res.error) {
      showToast(`Error adding unit: ${res.error}`);
      throw new Error(res.error);
    } else {
      showToast(`Unit ${data.unitNumber} added to property.`);
      await loadData();
    }
  };

  const handleUpdateUnit = async (data: {
    unitNumber: string;
    bedrooms: number;
    bathrooms: number;
    monthlyRent: number;
    occupancyStatus: 'vacant' | 'occupied' | 'maintenance';
  }) => {
    if (!user?.id || !selectedUnitForEdit) return;
    const res = await updatePropertyUnit({
      landlordId: user.id,
      unitId: selectedUnitForEdit.id,
      propertyId: selectedUnitForEdit.property_id,
      ...data,
    });
    if (res.error) {
      showToast(`Error updating unit: ${res.error}`);
      throw new Error(res.error);
    } else {
      showToast(`Unit ${data.unitNumber} updated successfully.`);
      await loadData();
    }
  };

  const handleDeleteUnit = async (unitId: string, propertyId: string) => {
    if (!user?.id) return;
    const res = await deletePropertyUnit({
      landlordId: user.id,
      unitId,
      propertyId,
    });
    if (res.error) {
      showToast(res.error);
    } else {
      showToast('Unit removed successfully.');
      await loadData();
    }
  };

  const handleCreateInvitation = async (data: {
    propertyId: string;
    propertyUnitId?: string;
    tenantEmail: string;
    rentAmount: number;
    securityDeposit: number;
    dueDayOfMonth: number;
    startDate: string;
    endDate?: string;
  }) => {
    if (!user?.id) throw new Error('Landlord not authenticated');
    const res = await createTenancyInvitation({
      landlordId: user.id,
      ...data,
    });
    if (res.error || !res.data) {
      throw new Error(res.error || 'Failed to create invitation');
    }
    showToast(`Invitation generated for ${data.tenantEmail}`);
    await loadData();
    return res.data;
  };

  const handleRevokeInvitation = async (invitationId: string) => {
    if (!user?.id) return;
    const res = await revokeTenancyInvitation({
      landlordId: user.id,
      invitationId,
    });
    if (res.error) {
      showToast(`Error revoking invitation: ${res.error}`);
    } else {
      showToast('Invitation revoked.');
      await loadData();
    }
  };

  const handleTerminateTenancy = async (tenancyId: string, unitId?: string, reason?: string) => {
    if (!user?.id) return;
    const res = await terminateTenancy({
      landlordId: user.id,
      tenancyId,
      unitId,
      reason,
    });
    if (res.error) {
      showToast(`Error terminating tenancy: ${res.error}`);
    } else {
      showToast('Tenancy contract concluded. Records preserved for audit.');
      await loadData();
    }
  };

  const handleConnectTenant = async (data: {
    propertyId: string;
    propertyUnitId?: string;
    tenantEmail: string;
    rentAmount: number;
    securityDeposit: number;
    startDate: string;
    endDate?: string;
    dueDayOfMonth: number;
  }) => {
    if (!user?.id) return;
    const res = await connectTenantToProperty({
      landlordId: user.id,
      ...data,
    });
    if (res.error) {
      showToast(`Error connecting tenant: ${res.error}`);
      throw new Error(res.error);
    } else {
      showToast(`Tenant lease activated for ${data.tenantEmail}. First invoice generated.`);
      await loadData();
    }
  };

  const handleRecordPayment = async (data: {
    tenancyId: string;
    tenantId: string;
    billingPeriod: string;
    amountDue: number;
    amountPaid: number;
    paymentMethod: PaymentMethod;
    transactionRef: string;
    notes?: string;
  }) => {
    if (!user?.id) return;
    const res = await recordLandlordPayment({
      landlordId: user.id,
      ...data,
    });
    if (res.error) {
      showToast(`Error recording payment: ${res.error}`);
      throw new Error(res.error);
    } else {
      showToast(`Rent payment of ${formatINR(data.amountPaid)} recorded with receipt.`);
      await loadData();
    }
  };

  const handleCreateUtilityBill = async (data: {
    tenancyId: string;
    tenantId?: string;
    utilityType: UtilityType;
    providerName?: string;
    billingPeriod: string;
    amount: number;
    dueDate: string;
  }) => {
    if (!user?.id) return;
    const res = await createUtilityBill({
      landlordId: user.id,
      ...data,
    });
    if (res.error) {
      showToast(`Error creating utility invoice: ${res.error}`);
      throw new Error(res.error);
    } else {
      showToast(`Utility invoice (${data.utilityType}) dispatched to tenant.`);
      await loadData();
    }
  };

  const handleAdvanceTicketStatus = async (ticketId: string, currentStatus: TicketStatus, tenantId?: string, ticketNumber?: string) => {
    if (!user?.id) return;
    const nextStatus: TicketStatus =
      currentStatus === 'Submitted' || currentStatus === 'Reported' || currentStatus === 'Reopened'
        ? 'In Progress'
        : 'Resolved';
    const resolutionNote = nextStatus === 'Resolved' 
      ? 'Inspection verified and maintenance work completed by landlord team.'
      : 'Technician assigned and scheduled for inspection.';

    const res = await updateComplaintStatus({
      ticketId,
      userId: user.id,
      newStatus: nextStatus,
      resolutionNotes: resolutionNote,
      tenantId,
      ticketNumber,
    });

    if (!res.success) {
      showToast(`Error updating ticket: ${res.error || 'Unknown error'}`);
    } else {
      showToast(`Ticket #${ticketNumber || ticketId.slice(0, 8)} status set to "${nextStatus}".`);
      await loadData();
    }
  };

  const handleUploadDocument = async (data: {
    tenancyId: string;
    propertyId?: string | null;
    name: string;
    documentType: DbDocumentType;
    file: File;
    notes?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    if (!user?.id) {
      return { success: false, error: 'User not authenticated' };
    }
    const targetTenancyId = data.tenancyId || dashboardData?.tenancies[0]?.id;
    if (!targetTenancyId) {
      showToast('No active tenancy found to link this document.');
      return { success: false, error: 'No active tenancy found to link this document.' };
    }
    const tenancyObj = dashboardData?.tenancies.find(t => t.id === targetTenancyId);
    const res = await uploadPrivateRentalDocument({
      tenancyId: targetTenancyId,
      propertyId: data.propertyId || tenancyObj?.property_id || null,
      uploadedBy: user.id,
      recipientUserId: tenancyObj?.tenant_id || null,
      name: data.name,
      documentType: data.documentType,
      file: data.file,
      notes: data.notes,
    });
    if (res.error) {
      showToast(`Error uploading document: ${res.error}`);
      return { success: false, error: res.error };
    } else {
      showToast(`Document "${data.name}" securely uploaded to private vault.`);
      await loadData();
      return { success: true };
    }
  };

  const handleToggleArchiveDoc = async (docId: string, currentlyArchived: boolean) => {
    const res = await archiveRentalDocument(docId, !currentlyArchived);
    if (!res.success) {
      showToast(`Error updating document: ${res.error || 'Unknown error'}`);
      return;
    }
    await loadData();
    showToast(currentlyArchived ? 'Document restored to active vault.' : 'Document archived (record preserved).');
  };

  const handleDeleteDoc = async (doc: import('../../types').DbRentalDocument) => {
    const res = await deleteNonHistoricalDocument(doc);
    if (!res.success) {
      showToast(res.error || 'Cannot delete this document.');
      return;
    }
    await loadData();
    showToast('Document removed from vault.');
  };

  // Phase 5: Receipts & Financial Handlers
  const handleOpenReceiptFromObligation = (payment: RentPayment) => {
    if (!onOpenReceipt) return;
    const tenancy = dashboardData?.tenancies.find(t => t.id === payment.tenancy_id);
    const unitObj = dashboardData?.units.find(u => u.id === tenancy?.property_unit_id);
    const unitNumber = unitObj ? `Unit ${unitObj.unit_number}` : tenancy?.property?.unit_number || 'Unit 1';
    
    onOpenReceipt({
      id: payment.id,
      month: payment.billing_period,
      rentAmount: payment.amount_paid,
      utilityAmount: 0,
      total: payment.amount_paid,
      dueDate: payment.due_date,
      status: payment.status === 'paid' ? 'Paid' : payment.status === 'partially_paid' ? 'Partially Paid' : payment.status === 'overdue' ? 'Overdue' : 'Upcoming',
      receiptId: payment.receipt_number || `RSH-RCP-${payment.id.slice(0, 8)}`,
      paymentMethod: payment.payment_method || 'UPI',
      propertyName: tenancy?.property?.name || 'Property',
      unitNumber,
      address: tenancy?.property?.address ? `${tenancy.property.address}, ${tenancy.property.city || ''}` : 'Property Address',
      tenantName: tenancy?.tenant?.full_name || tenancy?.tenant?.email || 'Valued Tenant',
      tenantEmail: tenancy?.tenant?.email || '',
      landlordName: displayName,
      landlordEmail: displayEmail,
      paymentDate: payment.payment_date ? formatDateIN(payment.payment_date) : undefined,
      transactionRef: payment.transaction_ref,
      notes: payment.notes,
      recordedBy: 'Landlord Record',
    });
  };

  const handleOpenReceiptFromTransaction = (txn: RentPaymentTransaction) => {
    if (!onOpenReceipt) return;
    const tenancy = dashboardData?.tenancies.find(t => t.id === txn.tenancy_id);
    const parentPayment = dashboardData?.payments.find(p => p.id === txn.rent_payment_id);
    const unitObj = dashboardData?.units.find(u => u.id === tenancy?.property_unit_id);
    const unitNumber = unitObj ? `Unit ${unitObj.unit_number}` : tenancy?.property?.unit_number || 'Unit 1';

    onOpenReceipt({
      id: txn.id,
      month: parentPayment?.billing_period || 'Current Billing Month',
      rentAmount: txn.amount,
      utilityAmount: 0,
      total: txn.amount,
      dueDate: parentPayment?.due_date || txn.payment_date,
      status: txn.is_reversal ? 'Upcoming' : 'Paid',
      receiptId: txn.receipt_number || `TXN-${txn.id.slice(0, 8)}`,
      paymentMethod: txn.payment_method,
      propertyName: tenancy?.property?.name || 'Property',
      unitNumber,
      address: tenancy?.property?.address ? `${tenancy.property.address}, ${tenancy.property.city || ''}` : 'Property Address',
      tenantName: tenancy?.tenant?.full_name || tenancy?.tenant?.email || 'Valued Tenant',
      tenantEmail: tenancy?.tenant?.email || '',
      landlordName: displayName,
      landlordEmail: displayEmail,
      paymentDate: formatDateIN(txn.payment_date),
      transactionRef: txn.transaction_ref,
      notes: txn.notes || (txn.is_reversal ? `Reversed: ${txn.reversal_reason}` : 'Recorded by Landlord'),
      recordedBy: 'Landlord',
      isReversal: txn.is_reversal,
    });
  };

  const handleRecordDepositDeduction = async (params: {
    tenancyId: string;
    depositId: string;
    amount: number;
    reason: string;
  }) => {
    if (!user?.id) return;
    const res = await recordSecurityDepositDeduction({
      landlordId: user.id,
      tenancyId: params.tenancyId,
      depositId: params.depositId,
      amount: params.amount,
      reason: params.reason,
    });
    if (res.error) {
      showToast(`Error recording deduction: ${res.error}`);
      throw new Error(res.error);
    } else {
      showToast(`Deduction of ${formatINR(params.amount)} recorded in audit ledger.`);
      setRecordDeductionOpen(false);
      await loadData();
    }
  };

  const handleRecordDepositRefund = async (params: {
    tenancyId: string;
    depositId: string;
    amount: number;
    paymentMethod: PaymentMethod;
    transactionRef?: string;
    notes?: string;
  }) => {
    if (!user?.id) return;
    const res = await recordSecurityDepositRefund({
      landlordId: user.id,
      tenancyId: params.tenancyId,
      depositId: params.depositId,
      amount: params.amount,
      paymentMethod: params.paymentMethod,
      transactionRef: params.transactionRef,
      notes: params.notes,
    });
    if (res.error) {
      showToast(`Error recording refund: ${res.error}`);
      throw new Error(res.error);
    } else {
      showToast(`Refund disbursement of ${formatINR(params.amount)} recorded.`);
      setRecordRefundOpen(false);
      await loadData();
    }
  };

  const handleReversePayment = async (params: {
    transactionId: string;
    rentPaymentId: string;
    tenancyId: string;
    reversalReason: string;
  }) => {
    if (!user?.id) return;
    const res = await reversePaymentTransaction({
      landlordId: user.id,
      tenancyId: params.tenancyId,
      transactionId: params.transactionId,
      rentPaymentId: params.rentPaymentId,
      reversalReason: params.reversalReason,
    });
    if (res.error) {
      showToast(`Error reversing payment: ${res.error}`);
      throw new Error(res.error);
    } else {
      showToast('Payment reversed. Audit history preserved with justification.');
      setReversePaymentOpen(false);
      setSelectedTransactionForReversal(null);
      await loadData();
    }
  };

  const handlePayUtility = async (params: {
    billId: string;
    amountPaid: number;
    paymentMethod: PaymentMethod;
    transactionRef: string;
    notes?: string;
  }) => {
    if (!user?.id || !selectedBillForPayment) return;
    const res = await recordLandlordUtilityPayment({
      landlordId: user.id,
      tenancyId: selectedBillForPayment.tenancy_id,
      billId: params.billId,
      amountPaid: params.amountPaid,
      paymentMethod: params.paymentMethod,
      transactionRef: params.transactionRef,
      notes: params.notes,
    });
    if (res.error) {
      showToast(`Error recording utility payment: ${res.error}`);
      throw new Error(res.error);
    } else {
      showToast(`Utility receipt recorded (${formatINR(params.amountPaid)}).`);
      setPayUtilityModalOpen(false);
      setSelectedBillForPayment(null);
      await loadData();
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setIsUpdatingName(true);
    const res = await updateProfileName(newName.trim());
    setIsUpdatingName(false);
    if (res.success) {
      setEditNameOpen(false);
      showToast('Profile name updated successfully.');
    } else {
      showToast(res.error || 'Failed to update name.');
    }
  };

  const displayName = profile?.full_name || user?.user_metadata?.full_name || 'Verified Landlord';
  const displayEmail = profile?.email || user?.email || 'landlord@rentshield.com';

  const stats = dashboardData?.stats || {
    totalCollectedCurrentMonth: 0,
    totalOutstandingCurrentMonth: 0,
    totalRentDueCurrentMonth: 0,
    totalOverdueAmount: 0,
    overdueCount: 0,
    totalUtilitiesPending: 0,
    totalSecurityDeposits: 0,
    totalDepositsHeld: 0,
    totalDepositsDeducted: 0,
    totalDepositsRefunded: 0,
    occupancyRate: 0,
    totalProperties: 0,
    totalUnits: 0,
    occupiedUnits: 0,
    activeTicketsCount: 0,
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-20 right-4 z-50 bg-navy-900 text-white px-4 py-3 rounded-xl shadow-elevated border border-teal-500/40 flex items-center gap-2.5 text-xs font-semibold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Top Application Bar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-navy-900/95 backdrop-blur-md border-b border-slate-200 dark:border-navy-800 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-navy-900 dark:bg-teal-600 flex items-center justify-center text-teal-400 dark:text-white shadow-xs">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight text-navy-900 dark:text-white">
                  Rent<span className="text-teal-600 dark:text-teal-400">Shield</span>
                </span>
                <span className="ml-2 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded">
                  Landlord Hub
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Center */}
            {user?.id && (
              <NotificationCenter
                userId={user.id}
                role="landlord"
                onNavigateTab={(tab) => {
                  if (['roll', 'properties', 'tickets', 'tenants', 'documents', 'financials', 'profile'].includes(tab)) {
                    setActiveTab(tab as typeof activeTab);
                  }
                }}
                onToast={showToast}
              />
            )}

            {/* Refresh Button */}
            <button
              onClick={loadData}
              disabled={isLoading}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 transition-all border border-slate-200/80 dark:border-navy-700"
              title="Refresh database records"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-teal-500' : ''}`} />
            </button>

            {/* Theme Toggle */}
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 transition-all border border-slate-200/80 dark:border-navy-700"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>

            {/* Landlord Profile Pill */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-navy-850 rounded-xl border border-slate-200/60 dark:border-navy-700">
              <div className="w-6 h-6 rounded-full bg-navy-900 text-teal-400 dark:bg-teal-600 dark:text-white flex items-center justify-center text-xs font-bold">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div className="flex flex-col text-left">
                <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                  {displayName}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  {displayEmail}
                </span>
              </div>
            </div>

            {/* Sign Out Button */}
            <button
              onClick={async () => {
                await signOut();
                onBackToHome();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/50 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full space-y-6">

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="space-y-4 animate-pulse">
            <div className="h-44 bg-slate-200 dark:bg-navy-900 rounded-3xl" />
            <div className="h-10 bg-slate-200 dark:bg-navy-900 rounded-xl w-1/2" />
            <div className="h-64 bg-slate-200 dark:bg-navy-900 rounded-3xl" />
          </div>
        )}

        {/* Error State */}
        {loadError && !isLoading && (
          <div className="p-6 rounded-3xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
            <h3 className="font-bold text-rose-900 dark:text-rose-200 text-sm">
              Error Loading Landlord Data
            </h3>
            <p className="text-xs text-rose-700 dark:text-rose-300 max-w-md mx-auto">
              {loadError}
            </p>
            <button
              onClick={loadData}
              className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold shadow hover:bg-rose-500 transition-all"
            >
              Retry Connection
            </button>
          </div>
        )}

        {/* Empty State when 0 properties registered */}
        {!isLoading && !loadError && dashboardData && dashboardData.properties.length === 0 && (
          <LandlordEmptyState
            userName={displayName}
            userEmail={displayEmail}
            onOpenCreateProperty={() => setCreatePropertyOpen(true)}
          />
        )}

        {/* Full Landlord Dashboard when properties exist */}
        {!isLoading && !loadError && dashboardData && dashboardData.properties.length > 0 && (
          <>
            {/* Welcome Banner Card */}
            <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 text-white rounded-2xl p-6 sm:p-8 shadow-card relative overflow-hidden border border-navy-800">
              <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-teal-500/5 blur-3xl pointer-events-none" />
              
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold border border-teal-500/30">
                      <Sparkles className="w-3 h-3 text-teal-400" />
                      <span>Verified Property Owner &bull; {stats.totalProperties} Properties &bull; {stats.totalUnits} Units</span>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/40 uppercase tracking-wider">
                      Live Database Sync
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-2">
                    Landlord Portfolio: {displayName}
                  </h1>
                  <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
                    Managing <span className="font-semibold text-teal-300">{dashboardData.properties[0]?.name}</span> and connected units. Current occupancy is at <span className="font-semibold text-emerald-400">{stats.occupancyRate}%</span>.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    onClick={() => setCreatePropertyOpen(true)}
                    className="px-4 py-2.5 bg-teal-500 hover:bg-teal-400 text-navy-950 font-bold text-xs rounded-xl shadow transition-all flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Property</span>
                  </button>
                  <button
                    onClick={() => setConnectTenantOpen(true)}
                    className="px-4 py-2.5 bg-navy-800 hover:bg-navy-700 text-white font-semibold text-xs rounded-xl border border-navy-700 transition-all flex items-center gap-2"
                  >
                    <Users className="w-4 h-4 text-teal-400" />
                    <span>Connect Tenant</span>
                  </button>
                </div>
              </div>

              {/* Real Database Financial Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-navy-800/80">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-slate-400 font-medium">Rent Collected</p>
                    <span className="text-[9px] text-emerald-400/80 font-mono">Database</span>
                  </div>
                  <p className="text-lg font-bold text-emerald-400 mt-0.5">₹{stats.totalCollectedCurrentMonth.toLocaleString('en-IN')}</p>
                  <p className="text-[10px] text-slate-400">{stats.occupiedUnits} units active</p>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-slate-400 font-medium">Pending Rent Dues</p>
                    <span className="text-[9px] text-amber-300/80 font-mono">Ledger Balance</span>
                  </div>
                  <p className="text-lg font-bold text-amber-300 mt-0.5">₹{stats.totalOutstandingCurrentMonth.toLocaleString('en-IN')}</p>
                  <p className="text-[10px] text-amber-400">{stats.totalOutstandingCurrentMonth > 0 ? 'Unpaid rent balance' : 'All obligations settled'}</p>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-slate-400 font-medium">Deposits Held</p>
                    <span className="text-[9px] text-teal-300/80 font-mono">Ledger</span>
                  </div>
                  <p className="text-lg font-bold text-teal-300 mt-0.5">₹{(stats.totalDepositsHeld || stats.totalSecurityDeposits).toLocaleString('en-IN')}</p>
                  <p className="text-[10px] text-slate-400">Net deposit balance</p>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-slate-400 font-medium">Maintenance Tickets</p>
                    <span className="text-[9px] text-rose-300/80 font-mono">Active</span>
                  </div>
                  <p className="text-lg font-bold text-white mt-0.5">
                    {stats.activeTicketsCount} Open
                  </p>
                  <p className="text-[10px] text-teal-400">Live ticket queue</p>
                </div>
              </div>
            </div>

            {/* Dashboard Tabs */}
            <div className="flex border-b border-slate-200 dark:border-navy-800 overflow-x-auto space-x-2 scrollbar-none">
              <button
                onClick={() => setActiveTab('roll')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'roll'
                    ? 'border-teal-500 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Receipt className="w-4 h-4" />
                <span>Rent Roll &amp; Collections ({dashboardData.tenancies.length} Active)</span>
              </button>

              <button
                onClick={() => setActiveTab('properties')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'properties'
                    ? 'border-teal-500 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Building className="w-4 h-4" />
                <span>Properties &amp; Units ({dashboardData.properties.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('tickets')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'tickets'
                    ? 'border-teal-500 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Wrench className="w-4 h-4" />
                <span>Maintenance Complaints ({dashboardData.tickets.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('tenants')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'tenants'
                    ? 'border-teal-500 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Tenant Roster &amp; Leases</span>
              </button>

              <button
                onClick={() => setActiveTab('documents')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'documents'
                    ? 'border-teal-500 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Compliance Documents ({dashboardData.documents.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('financials')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'financials'
                    ? 'border-teal-500 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Yield &amp; Ledgers</span>
              </button>

              <button
                onClick={() => setActiveTab('profile')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'profile'
                    ? 'border-teal-500 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <User className="w-4 h-4" />
                <span>Account Profile</span>
              </button>
            </div>

            {/* TAB 1: RENT ROLL & COLLECTIONS */}
            {activeTab === 'roll' && (
              <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 overflow-hidden">
                {/* Header & Controls */}
                <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <span>Real Property Rent Roll &amp; Ledgers</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                        Live Database
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Manage monthly rent obligations, audited transaction histories, reversals, and utility bills
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {dashboardData.tenancies.length > 0 && (
                      <>
                        <button
                          onClick={() => setRecordPaymentOpen(true)}
                          className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Record Payment</span>
                        </button>
                        <button
                          onClick={() => setCreateUtilityOpen(true)}
                          className="px-3 py-1.5 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-750 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                        >
                          <Zap className="w-3.5 h-3.5 text-amber-500" />
                          <span>Add Utility Bill</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Sub-Tabs: Obligations vs Transactions Audit Trail vs Utilities */}
                <div className="p-3 bg-slate-50/80 dark:bg-navy-950/60 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setRollSubTab('obligations')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
                        rollSubTab === 'obligations'
                          ? 'bg-white dark:bg-navy-900 text-teal-700 dark:text-teal-400 shadow-xs border border-slate-200 dark:border-navy-750'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Rent Obligations ({dashboardData.payments.length})</span>
                    </button>
                    <button
                      onClick={() => setRollSubTab('transactions')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
                        rollSubTab === 'transactions'
                          ? 'bg-white dark:bg-navy-900 text-teal-700 dark:text-teal-400 shadow-xs border border-slate-200 dark:border-navy-750'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>Transaction Audit Trail ({dashboardData.paymentTransactions?.length || 0})</span>
                    </button>
                    <button
                      onClick={() => setRollSubTab('utilities')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
                        rollSubTab === 'utilities'
                          ? 'bg-white dark:bg-navy-900 text-teal-700 dark:text-teal-400 shadow-xs border border-slate-200 dark:border-navy-750'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      <span>Utility Invoices ({dashboardData.utilityBills?.length || 0})</span>
                    </button>
                  </div>

                  <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline">
                    Dynamic Overdue Engine &bull; Zero Demo Rows
                  </span>
                </div>

                {/* Application Records Disclaimer Banner */}
                <div className="px-4 py-2 bg-amber-50/70 dark:bg-amber-950/20 border-b border-amber-200/50 dark:border-amber-900/30 flex items-center gap-2 text-[11px] text-amber-800 dark:text-amber-300">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    <strong>Application Records Notice:</strong> Manually recorded payments represent application-level acknowledgments and are not automated bank escrow settlements. All reversals preserve complete audit logs.
                  </span>
                </div>

                {dashboardData.tenancies.length === 0 ? (
                  <div className="p-12 text-center text-slate-500 dark:text-slate-400">
                    <Users className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-semibold mb-1">No Tenants Connected Yet</p>
                    <p className="text-xs max-w-sm mx-auto mb-4">
                      Connect your tenants with their email to view rent obligations and record collections.
                    </p>
                    <button
                      onClick={() => setConnectTenantOpen(true)}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                    >
                      Connect First Tenant
                    </button>
                  </div>
                ) : (
                  <>
                    {/* SUB-VIEW A: RENT OBLIGATIONS */}
                    {rollSubTab === 'obligations' && (
                      <div className="overflow-x-auto">
                        {dashboardData.payments.length === 0 ? (
                          <div className="p-12 text-center text-slate-500 dark:text-slate-400">
                            <FileSpreadsheet className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                            <p className="text-sm font-semibold mb-1">No Rent Obligations Logged</p>
                            <p className="text-xs max-w-sm mx-auto mb-4">
                              Click &ldquo;Record Payment&rdquo; to log your first rent receipt and invoice.
                            </p>
                            <button
                              onClick={() => setRecordPaymentOpen(true)}
                              className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                            >
                              Record Payment
                            </button>
                          </div>
                        ) : (
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-50 dark:bg-navy-850 border-b border-slate-200 dark:border-navy-800 text-slate-600 dark:text-slate-300 font-bold">
                                <th className="py-3 px-4">Apartment Unit &amp; Property</th>
                                <th className="py-3 px-4">Tenant Name</th>
                                <th className="py-3 px-4">Billing Month</th>
                                <th className="py-3 px-4">Due Date</th>
                                <th className="py-3 px-4">Amount Due</th>
                                <th className="py-3 px-4">Amount Paid</th>
                                <th className="py-3 px-4">Pending Due</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                              {dashboardData.payments.map((p) => {
                                const tenancy = dashboardData.tenancies.find(t => t.id === p.tenancy_id);
                                const unitObj = dashboardData.units.find(u => u.id === tenancy?.property_unit_id);
                                const rawUnit = unitObj?.unit_number || tenancy?.property?.unit_number || 'Unit 1';
                                const unitNumber = rawUnit.toLowerCase().startsWith('unit') ? rawUnit : `Unit ${rawUnit}`;
                                const balance = Math.max(0, Number(p.amount_due) - Number(p.amount_paid || 0));

                                return (
                                  <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-850/50 transition-colors">
                                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="px-2 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 font-extrabold text-xs border border-teal-200 dark:border-teal-800">
                                          {unitNumber}
                                        </span>
                                        <span className="text-xs font-semibold">{tenancy?.property?.name || 'Property'}</span>
                                      </div>
                                      <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                                        {tenancy?.property?.city || 'Bangalore'} {tenancy?.property?.address ? `• ${tenancy.property.address}` : ''}
                                      </div>
                                    </td>
                                    <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                                      {tenancy?.tenant?.full_name || tenancy?.tenant?.email || 'Valued Tenant'}
                                      <div className="text-[10px] text-slate-400">
                                        {tenancy?.tenant?.email}
                                      </div>
                                    </td>
                                    <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                                      {p.billing_period}
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                                      {formatDateIN(p.due_date)}
                                    </td>
                                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                                      {formatINR(p.amount_due)}
                                    </td>
                                    <td className="py-3.5 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                                      {formatINR(p.amount_paid || 0)}
                                    </td>
                                    <td className="py-3.5 px-4 font-bold">
                                      {balance > 0 ? (
                                        <span className="text-amber-600 dark:text-amber-400">{formatINR(balance)}</span>
                                      ) : (
                                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">₹0 (Paid)</span>
                                      )}
                                    </td>
                                    <td className="py-3.5 px-4">
                                      {p.status === 'paid' ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500" />
                                          <span>Settled</span>
                                        </span>
                                      ) : p.status === 'partially_paid' ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                                          <Clock className="w-2.5 h-2.5 text-blue-500" />
                                          <span>Partially Paid</span>
                                        </span>
                                      ) : p.status === 'overdue' ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                                          <AlertCircle className="w-2.5 h-2.5 text-rose-500" />
                                          <span>Overdue</span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                          <Clock className="w-2.5 h-2.5 text-amber-500" />
                                          <span>Pending</span>
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                                      {Number(p.amount_paid || 0) > 0 && (
                                        <button
                                          onClick={() => handleOpenReceiptFromObligation(p)}
                                          className="px-2.5 py-1 text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/50 rounded-lg transition-colors inline-flex items-center gap-1"
                                          title="View printable rent receipt"
                                        >
                                          <Printer className="w-3 h-3" />
                                          <span>Receipt</span>
                                        </button>
                                      )}
                                      <button
                                        onClick={() => setRecordPaymentOpen(true)}
                                        className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-750 text-slate-700 dark:text-slate-300 rounded-lg transition-colors"
                                      >
                                        Record Payment
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}

                    {/* SUB-VIEW B: PAYMENT TRANSACTIONS AUDIT TRAIL */}
                    {rollSubTab === 'transactions' && (
                      <div className="overflow-x-auto">
                        {(!dashboardData.paymentTransactions || dashboardData.paymentTransactions.length === 0) ? (
                          <div className="p-12 text-center text-slate-500 dark:text-slate-400">
                            <History className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                            <p className="text-sm font-semibold mb-1">No Payment Transactions Recorded</p>
                            <p className="text-xs max-w-sm mx-auto">
                              Every offline payment logged by landlord or tenant creates an unalterable transaction ledger entry here.
                            </p>
                          </div>
                        ) : (
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-50 dark:bg-navy-850 border-b border-slate-200 dark:border-navy-800 text-slate-600 dark:text-slate-300 font-bold">
                                <th className="py-3 px-4">Date &amp; Receipt #</th>
                                <th className="py-3 px-4">Property &amp; Tenant</th>
                                <th className="py-3 px-4">Amount</th>
                                <th className="py-3 px-4">Method &amp; Ref</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4">Notes</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                              {dashboardData.paymentTransactions.map((txn: RentPaymentTransaction) => {
                                const tenancy = dashboardData.tenancies.find(t => t.id === txn.tenancy_id);
                                const unitObj = dashboardData.units.find(u => u.id === tenancy?.property_unit_id);
                                const unitNumber = unitObj ? `Unit ${unitObj.unit_number}` : tenancy?.property?.unit_number || 'Unit 1';

                                return (
                                  <tr key={txn.id} className={`hover:bg-slate-50/60 dark:hover:bg-navy-850/50 transition-colors ${txn.is_reversal ? 'opacity-60 bg-rose-50/30 dark:bg-rose-950/10' : ''}`}>
                                    <td className="py-3.5 px-4 font-mono">
                                      <div className="font-bold text-slate-900 dark:text-white">
                                        {txn.receipt_number || txn.id.slice(0, 12)}
                                      </div>
                                      <div className="text-[10px] text-slate-400">
                                        {formatDateIN(txn.payment_date)}
                                      </div>
                                    </td>
                                    <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                                      <div>{tenancy?.property?.name || 'Property'} &bull; {unitNumber}</div>
                                      <div className="text-[10px] text-slate-400">
                                        {tenancy?.tenant?.full_name || tenancy?.tenant?.email || 'Tenant'}
                                      </div>
                                    </td>
                                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                                      <span className={txn.is_reversal ? 'line-through text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}>
                                        {formatINR(txn.amount)}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4">
                                      <span className="font-semibold text-slate-800 dark:text-slate-200">{txn.payment_method}</span>
                                      <div className="text-[10px] text-slate-400 font-mono">
                                        Ref: {txn.transaction_ref || 'MANUAL'}
                                      </div>
                                    </td>
                                    <td className="py-3.5 px-4">
                                      {txn.is_reversal ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800" title={`Reversal reason: ${txn.reversal_reason}`}>
                                          <RotateCcw className="w-2.5 h-2.5 text-rose-500" />
                                          <span>Reversed</span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                          <Check className="w-2.5 h-2.5 text-emerald-500" />
                                          <span>Recorded</span>
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 text-[11px] max-w-xs truncate">
                                      {txn.is_reversal ? (
                                        <span className="text-rose-600 dark:text-rose-400 italic">Reversal: {txn.reversal_reason}</span>
                                      ) : (
                                        txn.notes || 'Recorded by Landlord'
                                      )}
                                    </td>
                                    <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                                      <button
                                        onClick={() => handleOpenReceiptFromTransaction(txn)}
                                        className="px-2.5 py-1 text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/50 rounded-lg transition-colors inline-flex items-center gap-1"
                                      >
                                        <Printer className="w-3 h-3" />
                                        <span>Receipt</span>
                                      </button>
                                      {!txn.is_reversal && (
                                        <button
                                          onClick={() => {
                                            setSelectedTransactionForReversal(txn);
                                            setReversePaymentOpen(true);
                                          }}
                                          className="px-2 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors inline-flex items-center gap-1"
                                          title="Reverse and correct this recorded entry"
                                        >
                                          <RotateCcw className="w-3 h-3" />
                                          <span>Reverse</span>
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}

                    {/* SUB-VIEW C: UTILITY INVOICES */}
                    {rollSubTab === 'utilities' && (
                      <div className="overflow-x-auto">
                        {(!dashboardData.utilityBills || dashboardData.utilityBills.length === 0) ? (
                          <div className="p-12 text-center text-slate-500 dark:text-slate-400">
                            <Zap className="w-10 h-10 mx-auto mb-3 text-amber-500" />
                            <p className="text-sm font-semibold mb-1">No Utility Invoices Created</p>
                            <p className="text-xs max-w-sm mx-auto mb-4">
                              Invoice electricity, water, gas, or society dues directly to tenancies.
                            </p>
                            <button
                              onClick={() => setCreateUtilityOpen(true)}
                              className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                            >
                              Add First Utility Invoice
                            </button>
                          </div>
                        ) : (
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-50 dark:bg-navy-850 border-b border-slate-200 dark:border-navy-800 text-slate-600 dark:text-slate-300 font-bold">
                                <th className="py-3 px-4">Utility Type</th>
                                <th className="py-3 px-4">Property &amp; Tenant</th>
                                <th className="py-3 px-4">Billing Period</th>
                                <th className="py-3 px-4">Due Date</th>
                                <th className="py-3 px-4">Amount Due</th>
                                <th className="py-3 px-4">Amount Paid</th>
                                <th className="py-3 px-4">Balance</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                              {dashboardData.utilityBills.map((bill) => {
                                const tenancy = dashboardData.tenancies.find(t => t.id === bill.tenancy_id);
                                const unitObj = dashboardData.units.find(u => u.id === tenancy?.property_unit_id);
                                const unitNumber = unitObj ? `Unit ${unitObj.unit_number}` : tenancy?.property?.unit_number || 'Unit 1';
                                const balance = Math.max(0, Number(bill.amount) - Number(bill.amount_paid || 0));

                                return (
                                  <tr key={bill.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-850/50 transition-colors">
                                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white capitalize flex items-center gap-2">
                                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                                      <span>{bill.utility_type}</span>
                                      {bill.provider_name && (
                                        <span className="text-[10px] text-slate-400 font-normal">({bill.provider_name})</span>
                                      )}
                                    </td>
                                    <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                                      <div>{tenancy?.property?.name || 'Property'} &bull; {unitNumber}</div>
                                      <div className="text-[10px] text-slate-400">
                                        {tenancy?.tenant?.full_name || tenancy?.tenant?.email || 'Tenant'}
                                      </div>
                                    </td>
                                    <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                                      {bill.billing_period}
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                                      {formatDateIN(bill.due_date)}
                                    </td>
                                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                                      {formatINR(bill.amount)}
                                    </td>
                                    <td className="py-3.5 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                                      {formatINR(bill.amount_paid || 0)}
                                    </td>
                                    <td className="py-3.5 px-4 font-bold">
                                      {balance > 0 ? (
                                        <span className="text-amber-600 dark:text-amber-400">{formatINR(balance)}</span>
                                      ) : (
                                        <span className="text-slate-400 dark:text-slate-500">₹0</span>
                                      )}
                                    </td>
                                    <td className="py-3.5 px-4">
                                      {bill.status === 'paid' ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500" />
                                          <span>Settled</span>
                                        </span>
                                      ) : bill.status === 'partially_paid' ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                                          <Clock className="w-2.5 h-2.5 text-blue-500" />
                                          <span>Partial</span>
                                        </span>
                                      ) : bill.status === 'overdue' ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                                          <AlertCircle className="w-2.5 h-2.5 text-rose-500" />
                                          <span>Overdue</span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                          <Clock className="w-2.5 h-2.5 text-amber-500" />
                                          <span>Pending</span>
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                      {bill.status !== 'paid' && (
                                        <button
                                          onClick={() => {
                                            setSelectedBillForPayment(bill);
                                            setPayUtilityModalOpen(true);
                                          }}
                                          className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-750 text-slate-700 dark:text-slate-300 rounded-lg transition-colors"
                                        >
                                          Record Payment
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TAB 2: PROPERTIES & UNITS */}
            {activeTab === 'properties' && (() => {
              const activeCount = dashboardData.properties.filter(p => !p.is_archived).length;
              const archivedCount = dashboardData.properties.filter(p => p.is_archived).length;

              const filteredProperties = dashboardData.properties.filter(p => {
                const isArchived = Boolean(p.is_archived);
                if (propertyArchiveFilter === 'active' && isArchived) return false;
                if (propertyArchiveFilter === 'archived' && !isArchived) return false;

                if (propertyTypeFilter !== 'all' && p.property_type !== propertyTypeFilter) return false;

                if (propertySearch.trim()) {
                  const q = propertySearch.toLowerCase();
                  const matchName = p.name?.toLowerCase().includes(q);
                  const matchCity = p.city?.toLowerCase().includes(q);
                  const matchAddress = p.address?.toLowerCase().includes(q);
                  if (!matchName && !matchCity && !matchAddress) return false;
                }
                return true;
              });

              return (
                <div className="space-y-4">
                  {/* Header & Main Actions */}
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <h3 className="font-bold text-base text-slate-900 dark:text-white">
                        Property &amp; Unit Portfolio
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {dashboardData.properties.length} total properties ({activeCount} active, {archivedCount} archived)
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCreatePropertyOpen(true)}
                        className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Property</span>
                      </button>
                      <button
                        onClick={() => {
                          setUnitModalTargetProperty(null);
                          setAddUnitOpen(true);
                        }}
                        className="px-3.5 py-2 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-navy-700 transition-colors flex items-center gap-1.5"
                      >
                        <Building className="w-4 h-4 text-teal-500" />
                        <span>Add Unit</span>
                      </button>
                    </div>
                  </div>

                  {/* Search, Filter Bar, and Active/Archived Toggle */}
                  <div className="bg-white dark:bg-navy-900 rounded-2xl p-3.5 shadow-card border border-slate-200 dark:border-navy-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-2 w-full sm:w-auto flex-1">
                      <div className="relative flex-1 max-w-sm">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={propertySearch}
                          onChange={(e) => setPropertySearch(e.target.value)}
                          placeholder="Search properties by name, city, address..."
                          className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-teal-500 outline-none"
                        />
                      </div>

                      <select
                        value={propertyTypeFilter}
                        onChange={(e) => setPropertyTypeFilter(e.target.value)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none shrink-0"
                      >
                        <option value="all">All Types</option>
                        <option value="1BHK">1 BHK</option>
                        <option value="2BHK">2 BHK</option>
                        <option value="3BHK">3 BHK</option>
                        <option value="Studio">Studio</option>
                        <option value="Villa">Villa</option>
                        <option value="Commercial">Commercial</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-navy-800 p-1 rounded-xl shrink-0">
                      <button
                        onClick={() => setPropertyArchiveFilter('active')}
                        className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                          propertyArchiveFilter === 'active'
                            ? 'bg-white dark:bg-navy-900 text-teal-700 dark:text-teal-400 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Active ({activeCount})
                      </button>
                      <button
                        onClick={() => setPropertyArchiveFilter('archived')}
                        className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                          propertyArchiveFilter === 'archived'
                            ? 'bg-white dark:bg-navy-900 text-teal-700 dark:text-teal-400 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Archived ({archivedCount})
                      </button>
                    </div>
                  </div>

                  {/* Properties Grid */}
                  {filteredProperties.length === 0 ? (
                    <div className="bg-white dark:bg-navy-900 rounded-2xl p-12 text-center shadow-card border border-slate-200 dark:border-navy-800 text-slate-500 dark:text-slate-400">
                      <Building2 className="w-10 h-10 mx-auto mb-3 text-slate-400" />
                      <p className="text-sm font-semibold mb-1">No matching properties found</p>
                      <p className="text-xs max-w-sm mx-auto">
                        {propertySearch || propertyTypeFilter !== 'all'
                          ? 'Try adjusting your search query or filters.'
                          : propertyArchiveFilter === 'archived'
                          ? 'You have no archived properties.'
                          : 'Get started by creating your first property listing.'}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredProperties.map((p) => {
                        const unitsForProp = dashboardData.units.filter(u => u.property_id === p.id);
                        const tenanciesForProp = dashboardData.tenancies.filter(t => t.property_id === p.id && t.status === 'active');
                        const totalUnits = unitsForProp.length || 1;
                        const occupiedUnits = tenanciesForProp.length;
                        const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;
                        const isArchived = Boolean(p.is_archived);

                        return (
                          <div
                            key={p.id}
                            className={`bg-white dark:bg-navy-900 rounded-2xl p-5 shadow-card border transition-all space-y-3.5 ${
                              isArchived
                                ? 'border-amber-200 dark:border-amber-900/60 opacity-80'
                                : 'border-slate-200 dark:border-navy-800 hover:border-teal-500/50'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 uppercase">
                                    {p.property_type}
                                  </span>
                                  {isArchived && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 uppercase">
                                      Archived
                                    </span>
                                  )}
                                </div>
                                <h4 className="font-bold text-base text-slate-900 dark:text-white mt-1.5">
                                  {p.name}
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {p.address}, {p.city}, {p.state} - {p.pincode}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 block">
                                  {p.monthly_rent ? formatINR(p.monthly_rent) : 'Flexible'}/mo
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  Deposit: {formatINR(p.security_deposit || 0)}
                                </span>
                              </div>
                            </div>

                            {/* Occupancy Indicator */}
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-100 dark:border-navy-800 space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-500 dark:text-slate-400 font-medium">Occupancy</span>
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                  {occupiedUnits} of {totalUnits} Units Leased ({occupancyRate}%)
                                </span>
                              </div>
                              <div className="w-full bg-slate-200 dark:bg-navy-800 h-2 rounded-full overflow-hidden">
                                <div
                                  className="bg-teal-500 h-full rounded-full transition-all duration-300"
                                  style={{ width: `${occupancyRate}%` }}
                                />
                              </div>
                            </div>

                            {p.description && (
                              <p className="text-xs text-slate-600 dark:text-slate-300 italic border-l-2 border-teal-500 pl-2">
                                {p.description}
                              </p>
                            )}

                            {/* Action Buttons */}
                            <div className="pt-3 border-t border-slate-100 dark:border-navy-800 flex items-center justify-between gap-2">
                              <button
                                onClick={() => {
                                  setSelectedPropertyForDetails(p);
                                  setPropertyDetailsOpen(true);
                                }}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-750 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5"
                              >
                                <Eye className="w-3.5 h-3.5 text-teal-500" />
                                <span>Details &amp; Units ({unitsForProp.length})</span>
                              </button>

                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => {
                                    setSelectedPropertyForEdit(p);
                                    setEditPropertyOpen(true);
                                  }}
                                  className="p-1.5 text-slate-500 hover:text-teal-600 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-lg transition-colors"
                                  title="Edit Property"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleToggleArchive(p.id, isArchived)}
                                  className={`p-1.5 rounded-lg transition-colors ${
                                    isArchived
                                      ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                                      : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                                  }`}
                                  title={isArchived ? 'Restore Property' : 'Archive Property'}
                                >
                                  {isArchived ? <RotateCcw className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* TAB 3: MAINTENANCE TICKETS & COMPLAINTS MANAGEMENT */}
            {activeTab === 'tickets' && (() => {
              const allTickets = dashboardData.tickets || [];
              const openTickets = allTickets.filter(t => t.status === 'Submitted' || t.status === 'Reported' || t.status === 'Reopened');
              const inProgressTickets = allTickets.filter(t => t.status === 'In Progress');
              const resolvedTickets = allTickets.filter(t => t.status === 'Resolved');
              const urgentTickets = allTickets.filter(t => (t.priority === 'Urgent' || t.priority === 'High') && t.status !== 'Resolved');

              const filteredTickets = allTickets.filter(t => {
                // Status Filter
                if (ticketStatusFilter !== 'all') {
                  if (ticketStatusFilter === 'Submitted' && (t.status === 'Submitted' || t.status === 'Reported')) {
                    // match
                  } else if (t.status !== ticketStatusFilter) {
                    return false;
                  }
                }

                // Property Filter
                if (ticketPropertyFilter !== 'all') {
                  const tenancy = dashboardData.tenancies.find(te => te.id === t.tenancy_id);
                  if (tenancy?.property_id !== ticketPropertyFilter) {
                    return false;
                  }
                }

                // Category Filter
                if (ticketCategoryFilter !== 'all' && t.category.toLowerCase() !== ticketCategoryFilter.toLowerCase()) {
                  return false;
                }

                // Priority Filter
                if (ticketPriorityFilter !== 'all' && t.priority !== ticketPriorityFilter) {
                  return false;
                }

                // Search query
                if (ticketSearch.trim()) {
                  const q = ticketSearch.toLowerCase();
                  const tenancy = dashboardData.tenancies.find(te => te.id === t.tenancy_id);
                  const tenantName = tenancy?.tenant?.full_name?.toLowerCase() || '';
                  const tenantEmail = tenancy?.tenant?.email?.toLowerCase() || '';
                  const propName = tenancy?.property?.name?.toLowerCase() || '';
                  const unitNum = tenancy?.property?.unit_number?.toLowerCase() || '';
                  const matchNum = t.ticket_number?.toLowerCase().includes(q);
                  const matchTitle = t.title?.toLowerCase().includes(q);
                  const matchDesc = t.description?.toLowerCase().includes(q);

                  if (!matchNum && !matchTitle && !matchDesc && !tenantName.includes(q) && !tenantEmail.includes(q) && !propName.includes(q) && !unitNum.includes(q)) {
                    return false;
                  }
                }

                return true;
              });

              return (
                <div className="space-y-4">
                  {/* KPI Mini-Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div className="bg-white dark:bg-navy-900 rounded-2xl p-4 border border-slate-200 dark:border-navy-800 shadow-card">
                      <span className="text-[11px] text-slate-400 font-semibold block">Action Needed</span>
                      <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                        {openTickets.length}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1">Submitted &bull; Awaiting action</p>
                    </div>

                    <div className="bg-white dark:bg-navy-900 rounded-2xl p-4 border border-slate-200 dark:border-navy-800 shadow-card">
                      <span className="text-[11px] text-slate-400 font-semibold block">In Progress</span>
                      <p className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1">
                        {inProgressTickets.length}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1">Technician inspecting</p>
                    </div>

                    <div className="bg-white dark:bg-navy-900 rounded-2xl p-4 border border-slate-200 dark:border-navy-800 shadow-card">
                      <span className="text-[11px] text-slate-400 font-semibold block">Urgent Priority</span>
                      <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">
                        {urgentTickets.length}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1">SLA critical repairs</p>
                    </div>

                    <div className="bg-white dark:bg-navy-900 rounded-2xl p-4 border border-slate-200 dark:border-navy-800 shadow-card">
                      <span className="text-[11px] text-slate-400 font-semibold block">Resolved</span>
                      <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                        {resolvedTickets.length}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1">Completed &amp; verified</p>
                    </div>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div>
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                          <span>Maintenance Complaints &amp; Service Oversight</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                            {filteredTickets.length} of {allTickets.length} Displayed
                          </span>
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Review, respond, dispatch technicians, and record formal resolution notes
                        </p>
                      </div>

                      <div className="flex bg-slate-100 dark:bg-navy-800 p-1 rounded-xl text-xs font-semibold overflow-x-auto">
                        {(['all', 'Submitted', 'In Progress', 'Resolved', 'Reopened'] as const).map(f => (
                          <button
                            key={f}
                            onClick={() => setTicketStatusFilter(f)}
                            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                              ticketStatusFilter === f
                                ? 'bg-white dark:bg-navy-900 text-teal-600 dark:text-teal-400 shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {f === 'Submitted' ? 'Submitted / Open' : f}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-navy-800">
                      {/* Search */}
                      <div className="relative flex-1 max-w-sm">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={ticketSearch}
                          onChange={(e) => setTicketSearch(e.target.value)}
                          placeholder="Search ticket #, issue, tenant, unit..."
                          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Property Filter */}
                        <select
                          value={ticketPropertyFilter}
                          onChange={(e) => setTicketPropertyFilter(e.target.value)}
                          className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-700 dark:text-slate-300 font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                        >
                          <option value="all">All Properties</option>
                          {dashboardData.properties.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>

                        {/* Category Filter */}
                        <select
                          value={ticketCategoryFilter}
                          onChange={(e) => setTicketCategoryFilter(e.target.value)}
                          className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-700 dark:text-slate-300 font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                        >
                          <option value="all">All Categories</option>
                          <option value="Plumbing">Plumbing</option>
                          <option value="Electrical">Electrical</option>
                          <option value="Water">Water</option>
                          <option value="Cleaning">Cleaning</option>
                          <option value="Structural Damage">Structural</option>
                          <option value="Security">Security</option>
                          <option value="Appliance">Appliance</option>
                          <option value="HVAC">HVAC</option>
                          <option value="Other">Other</option>
                        </select>

                        {/* Priority Filter */}
                        <select
                          value={ticketPriorityFilter}
                          onChange={(e) => setTicketPriorityFilter(e.target.value)}
                          className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-700 dark:text-slate-300 font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                        >
                          <option value="all">All Priorities</option>
                          <option value="Urgent">Urgent</option>
                          <option value="High">High</option>
                          <option value="Medium">Medium</option>
                          <option value="Low">Low</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Complaints Table */}
                  <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 overflow-hidden">
                    {filteredTickets.length === 0 ? (
                      <div className="p-12 text-center text-slate-500 dark:text-slate-400">
                        <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-emerald-500" />
                        <p className="text-sm font-semibold mb-1">
                          {allTickets.length === 0 ? 'Zero Open Complaints' : 'No matching complaints found'}
                        </p>
                        <p className="text-xs max-w-sm mx-auto">
                          {allTickets.length === 0
                            ? 'All maintenance requests across your properties have been resolved.'
                            : 'Try adjusting your status, property, category, or search filters.'}
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-navy-850 border-b border-slate-200 dark:border-navy-800 text-slate-600 dark:text-slate-300 font-bold">
                              <th className="py-3 px-4">Ticket Ref</th>
                              <th className="py-3 px-4">Apartment Unit &amp; Property</th>
                              <th className="py-3 px-4">Tenant</th>
                              <th className="py-3 px-4">Issue Summary</th>
                              <th className="py-3 px-4">Category &amp; Priority</th>
                              <th className="py-3 px-4">Status</th>
                              <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                            {filteredTickets.map((t) => {
                              const tenancy = dashboardData.tenancies.find(te => te.id === t.tenancy_id);
                              const unitObj = dashboardData.units.find(u => u.id === tenancy?.property_unit_id);
                              const rawUnit = unitObj?.unit_number || tenancy?.property?.unit_number || 'Unit 1';
                              const unitNumber = rawUnit.toLowerCase().startsWith('unit') ? rawUnit : `Unit ${rawUnit}`;

                              return (
                                <tr
                                  key={t.id}
                                  className="hover:bg-slate-50/60 dark:hover:bg-navy-850/50 transition-colors"
                                >
                                  {/* Ticket Ref */}
                                  <td className="py-3.5 px-4 font-mono font-bold text-teal-600 dark:text-teal-400">
                                    #{t.ticket_number}
                                    <div className="text-[10px] text-slate-400 font-normal">
                                      {formatDateIN(t.reported_date)}
                                    </div>
                                  </td>

                                  {/* Unit & Property */}
                                  <td className="py-3.5 px-4">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="px-2 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 font-extrabold text-xs border border-teal-200 dark:border-teal-800">
                                        {unitNumber}
                                      </span>
                                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                        {tenancy?.property?.name || 'Property'}
                                      </span>
                                    </div>
                                  </td>

                                  {/* Tenant */}
                                  <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                                    <div>{tenancy?.tenant?.full_name || tenancy?.tenant?.email || 'Valued Tenant'}</div>
                                    <div className="text-[10px] text-slate-400">{tenancy?.tenant?.email}</div>
                                  </td>

                                  {/* Title & Desc */}
                                  <td className="py-3.5 px-4 max-w-xs">
                                    <p className="font-bold text-slate-900 dark:text-white truncate">
                                      {t.title}
                                    </p>
                                    {t.description && (
                                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                        {t.description}
                                      </p>
                                    )}
                                    {t.photos_count > 0 && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-600 dark:text-teal-400 mt-0.5">
                                        <Paperclip className="w-2.5 h-2.5" />
                                        <span>Photo attached</span>
                                      </span>
                                    )}
                                  </td>

                                  {/* Category & Priority */}
                                  <td className="py-3.5 px-4">
                                    <div className="space-y-1">
                                      <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                                        {t.category}
                                      </span>
                                      <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                                        t.priority === 'Urgent'
                                          ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                                          : t.priority === 'High'
                                          ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                                          : 'bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300'
                                      }`}>
                                        {t.priority}
                                      </span>
                                    </div>
                                  </td>

                                  {/* Status */}
                                  <td className="py-3.5 px-4">
                                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                      t.status === 'Resolved'
                                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                        : t.status === 'In Progress'
                                        ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800'
                                        : t.status === 'Reopened'
                                        ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800'
                                        : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                                    }`}>
                                      {t.status === 'Resolved' ? (
                                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500" />
                                      ) : (
                                        <Clock className="w-2.5 h-2.5 text-current" />
                                      )}
                                      <span>{t.status === 'Reported' ? 'Submitted' : t.status}</span>
                                    </span>
                                  </td>

                                  {/* Action */}
                                  <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                                    {t.status !== 'Resolved' && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleAdvanceTicketStatus(t.id, t.status, tenancy?.tenant_id, t.ticket_number);
                                        }}
                                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-750 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1"
                                        title={t.status === 'Submitted' || t.status === 'Reported' ? 'Advance to In Progress' : 'Quick mark as Resolved'}
                                      >
                                        <Clock className="w-3 h-3 text-teal-500" />
                                        <span>{t.status === 'Submitted' || t.status === 'Reported' ? 'Start Repair' : 'Resolve'}</span>
                                      </button>
                                    )}
                                    <button
                                      onClick={() => {
                                        setSelectedTicketId(t.id);
                                        setTicketDetailsOpen(true);
                                      }}
                                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition-all shadow-xs inline-flex items-center gap-1"
                                    >
                                      <span>Manage &amp; Timeline</span>
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* TAB 4: TENANT ROSTER & LEASES */}
            {activeTab === 'tenants' && (() => {
              const activeTenancies = dashboardData.tenancies.filter(t => t.status === 'active');
              const pendingInvitations = dashboardData.invitations.filter(i => i.status === 'pending');

              const filteredTenancies = dashboardData.tenancies.filter(t => {
                if (tenantStatusFilter !== 'all' && t.status !== tenantStatusFilter) return false;

                if (tenantSearch.trim()) {
                  const q = tenantSearch.toLowerCase();
                  const matchTenantName = t.tenant?.full_name?.toLowerCase().includes(q);
                  const matchTenantEmail = t.tenant?.email?.toLowerCase().includes(q);
                  const matchPropertyName = t.property?.name?.toLowerCase().includes(q);
                  const matchUnit = t.property?.unit_number?.toLowerCase().includes(q);
                  if (!matchTenantName && !matchTenantEmail && !matchPropertyName && !matchUnit) return false;
                }
                return true;
              });

              const handleCopyInviteLink = (inv: TenancyInvitation) => {
                const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
                const link = `${origin}/?invite=${inv.token}`;
                navigator.clipboard.writeText(link);
                setCopiedInviteId(inv.id);
                showToast('Invitation link copied to clipboard.');
                setTimeout(() => setCopiedInviteId(null), 3000);
              };

              return (
                <div className="space-y-4">
                  {/* Top Bar */}
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <h3 className="font-bold text-base text-slate-900 dark:text-white">
                        Tenant Directory &amp; Leases
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {dashboardData.tenancies.length} total tenancy records ({activeTenancies.length} active leases) &bull; {pendingInvitations.length} pending invitations
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCreateInvitationOpen(true)}
                        className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center gap-1.5"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Invite Tenant</span>
                      </button>
                    </div>
                  </div>

                  {/* Sub-Tabs: Leases vs Invitations */}
                  <div className="bg-white dark:bg-navy-900 rounded-2xl p-2 shadow-card border border-slate-200 dark:border-navy-800 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setTenantSubTab('leases')}
                        className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 ${
                          tenantSubTab === 'leases'
                            ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Leased Tenants ({dashboardData.tenancies.length})</span>
                      </button>

                      <button
                        onClick={() => setTenantSubTab('invitations')}
                        className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 ${
                          tenantSubTab === 'invitations'
                            ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <LinkIcon className="w-3.5 h-3.5" />
                        <span>Secure Invitations ({dashboardData.invitations.length})</span>
                      </button>
                    </div>

                    {tenantSubTab === 'leases' && (
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <div className="relative flex-1 sm:w-64">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={tenantSearch}
                            onChange={(e) => setTenantSearch(e.target.value)}
                            placeholder="Search by tenant name, email, property..."
                            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-teal-500 outline-none"
                          />
                        </div>

                        <select
                          value={tenantStatusFilter}
                          onChange={(e) => setTenantStatusFilter(e.target.value)}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 outline-none shrink-0"
                        >
                          <option value="all">All Leases</option>
                          <option value="active">Active Only</option>
                          <option value="terminated">Terminated</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* SUB-VIEW A: LEASES DIRECTORY */}
                  {tenantSubTab === 'leases' && (
                    <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 overflow-hidden">
                      {filteredTenancies.length === 0 ? (
                        <div className="p-12 text-center text-slate-500 dark:text-slate-400">
                          <Users className="w-10 h-10 mx-auto mb-3 text-slate-400" />
                          <p className="text-sm font-semibold mb-1">No tenancy records match your criteria</p>
                          <p className="text-xs max-w-sm mx-auto">
                            {tenantSearch || tenantStatusFilter !== 'all'
                              ? 'Try adjusting your search query or filters.'
                              : 'Invite a tenant to register their lease agreement into your portfolio.'}
                          </p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-50 dark:bg-navy-850 border-b border-slate-200 dark:border-navy-800 text-slate-600 dark:text-slate-300 font-bold">
                                <th className="py-3 px-4">Tenant Name</th>
                                <th className="py-3 px-4">Email</th>
                                <th className="py-3 px-4">Property &amp; Unit</th>
                                <th className="py-3 px-4">Monthly Rent</th>
                                <th className="py-3 px-4">Lease Term</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                              {filteredTenancies.map((t) => {
                                const isLeaseActive = t.status === 'active';
                                const unitObj = dashboardData.units.find(u => u.id === t.property_unit_id);
                                const unitNumber = unitObj ? `Unit ${unitObj.unit_number}` : t.property?.unit_number || 'Unit 1';

                                return (
                                  <tr key={t.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-850/50 transition-colors">
                                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                                      {t.tenant?.full_name || 'Valued Tenant'}
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                                      {t.tenant?.email}
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                                      {t.property?.name}
                                      <span className="block text-[10px] text-slate-400 font-normal">
                                        {unitNumber} &bull; {t.property?.city}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                                      {formatINR(t.rent_amount)}
                                      <span className="block text-[10px] text-slate-400 font-normal">
                                        Due {t.due_day_of_month}th
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                                      {formatDateIN(t.start_date)} {t.end_date ? `to ${formatDateIN(t.end_date)}` : '(Indefinite)'}
                                    </td>
                                    <td className="py-3.5 px-4">
                                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        isLeaseActive
                                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                          : 'bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-400'
                                      }`}>
                                        {isLeaseActive ? 'Active Lease' : 'Terminated'}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                      <button
                                        onClick={() => {
                                          setSelectedTenancyForDetails(t);
                                          setTenancyDetailsOpen(true);
                                        }}
                                        className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-750 text-slate-700 dark:text-slate-300 rounded-lg transition-colors inline-flex items-center gap-1"
                                      >
                                        <Eye className="w-3 h-3 text-teal-500" />
                                        <span>View Agreement</span>
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SUB-VIEW B: INVITATIONS DIRECTORY */}
                  {tenantSubTab === 'invitations' && (
                    <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 overflow-hidden">
                      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                            Generated Onboarding Invitations
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Single-use crypto tokens for secure tenant authentication and lease acceptance
                          </p>
                        </div>
                      </div>

                      {dashboardData.invitations.length === 0 ? (
                        <div className="p-12 text-center text-slate-500 dark:text-slate-400">
                          <LinkIcon className="w-10 h-10 mx-auto mb-3 text-teal-500" />
                          <p className="text-sm font-semibold mb-1">No tenant invitations issued yet</p>
                          <p className="text-xs max-w-sm mx-auto mb-4">
                            Click &ldquo;Invite Tenant&rdquo; above to generate a shareable onboarding link for your property.
                          </p>
                          <button
                            onClick={() => setCreateInvitationOpen(true)}
                            className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl shadow transition-colors inline-flex items-center gap-1.5"
                          >
                            <UserPlus className="w-4 h-4" />
                            <span>Create First Invitation</span>
                          </button>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-50 dark:bg-navy-850 border-b border-slate-200 dark:border-navy-800 text-slate-600 dark:text-slate-300 font-bold">
                                <th className="py-3 px-4">Invited Email</th>
                                <th className="py-3 px-4">Property &amp; Unit</th>
                                <th className="py-3 px-4">Rent &amp; Deposit</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4">Expiry</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                              {dashboardData.invitations.map((inv) => {
                                const isPending = inv.status === 'pending';
                                const isExpired = inv.status === 'expired' || (isPending && new Date(inv.expires_at) <= new Date());
                                const isAccepted = inv.status === 'accepted';
                                const isRevoked = inv.status === 'revoked';

                                return (
                                  <tr key={inv.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-850/50 transition-colors">
                                    <td className="py-3.5 px-4 font-mono font-medium text-slate-900 dark:text-white">
                                      {inv.tenant_email}
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                                      {inv.property?.name || 'Property'}
                                      <span className="block text-[10px] text-slate-400">
                                        {inv.unit ? `Unit ${inv.unit.unit_number}` : 'Whole Property'}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                                      {formatINR(inv.rent_amount)}/mo
                                      <span className="block text-[10px] text-slate-400 font-normal">
                                        Deposit: {formatINR(inv.security_deposit || 0)}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4">
                                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        isAccepted
                                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                          : isRevoked
                                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                                          : isExpired
                                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                          : 'bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                                      }`}>
                                        {isAccepted ? 'Accepted' : isRevoked ? 'Revoked' : isExpired ? 'Expired' : 'Pending'}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 text-[11px]">
                                      {formatDateIN(inv.expires_at)}
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                      <div className="flex items-center justify-end gap-1.5">
                                        {isPending && !isExpired && (
                                          <>
                                            <button
                                              onClick={() => handleCopyInviteLink(inv)}
                                              className="px-2.5 py-1 text-[11px] font-semibold bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 rounded-lg transition-colors inline-flex items-center gap-1"
                                            >
                                              {copiedInviteId === inv.id ? (
                                                <>
                                                  <Check className="w-3 h-3 text-emerald-500" />
                                                  <span>Copied</span>
                                                </>
                                              ) : (
                                                <>
                                                  <Copy className="w-3 h-3" />
                                                  <span>Copy Link</span>
                                                </>
                                              )}
                                            </button>
                                            <button
                                              onClick={() => handleRevokeInvitation(inv.id)}
                                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                                              title="Revoke Invitation"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* TAB 5: COMPLIANCE DOCUMENTS */}
            {activeTab === 'documents' && (() => {
              const visibleDocs = dashboardData.documents.filter(d => docArchiveFilter === 'archived' ? Boolean(d.is_archived) : !d.is_archived);
              const archivedCount = dashboardData.documents.filter(d => Boolean(d.is_archived)).length;

              return (
                <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 overflow-hidden">
                  <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        Private Rental Agreements &amp; Legal Vault
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Stored in private Supabase Storage • Short-lived signed URLs • Historical records preserved
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex bg-slate-100 dark:bg-navy-800 p-0.5 rounded-xl text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => setDocArchiveFilter('active')}
                          className={`px-2.5 py-1 rounded-lg transition-colors ${docArchiveFilter === 'active' ? 'bg-white dark:bg-navy-900 text-teal-600 dark:text-teal-400 shadow-xs' : 'text-slate-600 dark:text-slate-400'}`}
                        >
                          Active ({dashboardData.documents.length - archivedCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setDocArchiveFilter('archived')}
                          className={`px-2.5 py-1 rounded-lg transition-colors ${docArchiveFilter === 'archived' ? 'bg-white dark:bg-navy-900 text-teal-600 dark:text-teal-400 shadow-xs' : 'text-slate-600 dark:text-slate-400'}`}
                        >
                          Archived ({archivedCount})
                        </button>
                      </div>
                      <button
                        onClick={() => setUploadDocOpen(true)}
                        className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Upload Document</span>
                      </button>
                    </div>
                  </div>

                  {visibleDocs.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 dark:text-slate-400">
                      <FileText className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                      <p className="text-sm font-semibold mb-1">
                        {docArchiveFilter === 'archived' ? 'No Archived Documents' : 'No Active Documents Uploaded'}
                      </p>
                      <p className="text-xs max-w-sm mx-auto mb-4">
                        {docArchiveFilter === 'archived'
                          ? 'Archived historical agreements, receipts, and bills will appear here.'
                          : 'Upload lease agreements, receipts, utility bills, or inspection records linked to your tenancies.'}
                      </p>
                      {docArchiveFilter === 'active' && (
                        <button
                          onClick={() => setUploadDocOpen(true)}
                          className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                        >
                          Upload First Document
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-navy-800">
                      {visibleDocs.map((doc) => {
                        const tenancyObj = dashboardData.tenancies.find(t => t.id === doc.tenancy_id);
                        const isProtected = isHistoricalDocumentType(doc.document_type);
                        const tenantLabel = tenancyObj?.tenant?.full_name || 'Tenant';
                        const propLabel = tenancyObj?.property?.name || 'Property';

                        return (
                          <div key={doc.id} className="p-4 sm:p-5 flex items-center justify-between flex-wrap gap-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                    {doc.name}
                                  </p>
                                  {isProtected && (
                                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
                                      Historical Record
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-400 mt-0.5">
                                  {mapDocTypeToCategory(doc.document_type)} • {propLabel} ({tenantLabel}) • {formatDateIN(doc.upload_date)} • {doc.file_size || '—'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => onViewDocument({
                                  id: doc.id,
                                  name: doc.name,
                                  category: mapDocTypeToCategory(doc.document_type),
                                  fileSize: doc.file_size || '—',
                                  uploadDate: formatDateIN(doc.upload_date),
                                  parties: [displayName, tenantLabel],
                                  isVerified: doc.is_verified,
                                  storagePath: doc.storage_path,
                                  mimeType: doc.mime_type,
                                  originalFilename: doc.original_filename,
                                  isArchived: doc.is_archived,
                                  notes: doc.notes,
                                })}
                                className="px-3 py-1.5 text-xs font-bold text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 rounded-lg transition-colors flex items-center gap-1.5"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View / Download</span>
                              </button>
                              <button
                                onClick={() => void handleToggleArchiveDoc(doc.id, Boolean(doc.is_archived))}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-navy-700 text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
                                title={doc.is_archived ? 'Restore document' : 'Archive document (preserves record)'}
                              >
                                {doc.is_archived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                              </button>
                              {!isProtected && (
                                <button
                                  onClick={() => void handleDeleteDoc(doc)}
                                  className="p-1.5 rounded-lg border border-slate-200 dark:border-navy-700 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                  title="Delete non-historical document"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* TAB 6: FINANCIALS & YIELD */}
            {activeTab === 'financials' && (
              <div className="space-y-6">
                {/* Real KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-slate-200 dark:border-navy-800 shadow-card">
                    <span className="text-[11px] text-slate-400 font-medium">Monthly Rent Collected</span>
                    <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                      {formatINR(stats.totalCollectedCurrentMonth)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                      {stats.totalOutstandingCurrentMonth > 0 ? (
                        <span className="text-amber-600 dark:text-amber-400 font-medium">
                          {formatINR(stats.totalOutstandingCurrentMonth)} balance remaining
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">All billing cycle dues cleared</span>
                      )}
                    </p>
                  </div>

                  <div className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-slate-200 dark:border-navy-800 shadow-card">
                    <span className="text-[11px] text-slate-400 font-medium">Net Deposits Held</span>
                    <p className="text-2xl font-extrabold text-teal-600 dark:text-teal-400 mt-1">
                      {formatINR(stats.totalDepositsHeld || stats.totalSecurityDeposits)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                      {formatINR(stats.totalDepositsDeducted || 0)} deducted &bull; {formatINR(stats.totalDepositsRefunded || 0)} refunded
                    </p>
                  </div>

                  <div className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-slate-200 dark:border-navy-800 shadow-card">
                    <span className="text-[11px] text-slate-400 font-medium">Utility Arrears</span>
                    <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                      {formatINR(stats.totalUtilitiesPending || 0)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                      Unpaid electricity, water &amp; maintenance bills
                    </p>
                  </div>

                  <div className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-slate-200 dark:border-navy-800 shadow-card">
                    <span className="text-[11px] text-slate-400 font-medium">Occupancy Ratio</span>
                    <p className="text-2xl font-extrabold text-navy-900 dark:text-white mt-1">
                      {stats.occupancyRate}%
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                      {stats.occupiedUnits} of {stats.totalUnits} rentable units occupied
                    </p>
                  </div>
                </div>

                {/* Security Deposits Custody & Returns Ledger */}
                <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 overflow-hidden">
                  <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-teal-500" />
                        <span>Security Deposit Custody &amp; Returns Ledger</span>
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Record itemized damage deductions, disburse refunds, and track unalterable net deposit balances
                      </p>
                    </div>
                    {dashboardData.securityDeposits.length > 0 && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setRecordDeductionOpen(true)}
                          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                        >
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                          <span>Record Deduction</span>
                        </button>
                        <button
                          onClick={() => setRecordRefundOpen(true)}
                          className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-colors shadow-xs inline-flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Disburse Refund</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="px-4 py-2 bg-slate-50 dark:bg-navy-950/70 border-b border-slate-200 dark:border-navy-800 text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <ShieldAlert className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                    <span>
                      <strong>Custody Disclosure:</strong> Security deposits are held directly by the property owner in compliance with tenancy agreements. Deductions require itemized justifications and refunds must include recorded transaction references.
                    </span>
                  </div>

                  {dashboardData.securityDeposits.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 dark:text-slate-400">
                      <Wallet className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
                      <p className="text-sm font-semibold mb-1">No Security Deposits on File</p>
                      <p className="text-xs max-w-sm mx-auto">
                        When you connect a tenant with a security deposit requirement, their deposit ledger entry is registered here.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-navy-850 border-b border-slate-200 dark:border-navy-800 text-slate-600 dark:text-slate-300 font-bold">
                            <th className="py-3 px-4">Property &amp; Unit</th>
                            <th className="py-3 px-4">Tenant</th>
                            <th className="py-3 px-4">Original Deposit</th>
                            <th className="py-3 px-4">Deductions</th>
                            <th className="py-3 px-4">Refunded</th>
                            <th className="py-3 px-4">Remaining Balance</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                          {dashboardData.securityDeposits.map((dep) => {
                            const tenancy = dashboardData.tenancies.find(t => t.id === dep.tenancy_id);
                            const unitObj = dashboardData.units.find(u => u.id === tenancy?.property_unit_id);
                            const unitNumber = unitObj ? `Unit ${unitObj.unit_number}` : tenancy?.property?.unit_number || 'Unit 1';
                            const original = Number(dep.deposit_amount);
                            const deductions = Number(dep.deductions_amount || 0);
                            const refunded = Number(dep.amount_returned || 0);
                            const remaining = Math.max(0, original - deductions - refunded);

                            return (
                              <tr key={dep.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-850/50 transition-colors">
                                <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                                  {tenancy?.property?.name || 'Property'}
                                  <div className="text-[10px] text-slate-400 font-normal">
                                    {unitNumber} &bull; {tenancy?.property?.city}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                                  <div>{tenancy?.tenant?.full_name || tenancy?.tenant?.email || 'Tenant'}</div>
                                  <div className="text-[10px] text-slate-400">{tenancy?.tenant?.email}</div>
                                </td>
                                <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                                  {formatINR(original)}
                                </td>
                                <td className="py-3.5 px-4 font-semibold text-rose-600 dark:text-rose-400">
                                  {deductions > 0 ? `-${formatINR(deductions)}` : '₹0'}
                                </td>
                                <td className="py-3.5 px-4 font-semibold text-blue-600 dark:text-blue-400">
                                  {refunded > 0 ? formatINR(refunded) : '₹0'}
                                </td>
                                <td className="py-3.5 px-4 font-bold text-teal-600 dark:text-teal-400">
                                  {formatINR(remaining)}
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    dep.status === 'fully_refunded'
                                      ? 'bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-400'
                                      : dep.status === 'partially_returned'
                                      ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                      : 'bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                                  }`}>
                                    {dep.status === 'fully_refunded' ? 'Settled & Closed' : dep.status === 'partially_returned' ? 'Partially Returned' : 'Held in Custody'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                                  {remaining > 0 && (
                                    <>
                                      <button
                                        onClick={() => setRecordDeductionOpen(true)}
                                        className="px-2 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors"
                                      >
                                        Deduct
                                      </button>
                                      <button
                                        onClick={() => setRecordRefundOpen(true)}
                                        className="px-2 py-1 text-[11px] font-semibold bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 rounded-lg transition-colors"
                                      >
                                        Refund
                                      </button>
                                    </>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Itemized Deduction History */}
                  {dashboardData.securityDeposits.some(d => d.deduction_records && d.deduction_records.length > 0) && (
                    <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-navy-800 bg-slate-50/50 dark:bg-navy-950/50 space-y-3">
                      <h5 className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                        Itemized Deductions Audit Trail
                      </h5>
                      <div className="space-y-2">
                        {dashboardData.securityDeposits.flatMap((dep) => 
                          (dep.deduction_records || []).map((rec, idx) => (
                            <div key={`${dep.id}-${idx}`} className="flex items-center justify-between p-3 bg-white dark:bg-navy-900 rounded-xl border border-slate-200/80 dark:border-navy-800 text-xs">
                              <div>
                                <span className="font-bold text-slate-900 dark:text-white">{rec.reason}</span>
                                <span className="text-[10px] text-slate-400 block">Date: {rec.date} &bull; Recorded By Landlord</span>
                              </div>
                              <span className="font-bold text-rose-600 dark:text-rose-400">-{formatINR(rec.amount)}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Tax Invoice & Compliance Note */}
                <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-card space-y-3">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-teal-500" />
                    <span>Income Tax &amp; Section 10(13A) HRA Receipts</span>
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
                    Rent receipts generated from the Rent Roll contain verified property addresses, landlord PAN attribution, and unique application receipt references for tenant HRA claims. All figures strictly reflect authenticated database ledger records.
                  </p>
                </div>
              </div>
            )}

            {/* TAB 7: ACCOUNT PROFILE */}
            {activeTab === 'profile' && (
              <div className="max-w-xl mx-auto bg-white dark:bg-navy-900 rounded-3xl p-6 sm:p-8 shadow-card border border-slate-200 dark:border-navy-800 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-teal-600 text-white flex items-center justify-center text-xl font-bold">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                      {displayName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {displayEmail}
                    </p>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 mt-1 uppercase">
                      Landlord Account
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-100 dark:border-navy-800 pt-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Account ID</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">{user?.id}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Account Role</span>
                    <span className="font-semibold text-teal-600 dark:text-teal-400">Landlord / Property Owner</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Row Level Security</span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                      <Check className="w-3.5 h-3.5" /> Enforced
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => {
                      setNewName(displayName);
                      setEditNameOpen(true);
                    }}
                    className="w-full py-2.5 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-750 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold transition-colors"
                  >
                    Edit Display Name
                  </button>
                </div>
              </div>
            )}
          </>
        )}

      </main>

      {/* Edit Profile Name Modal */}
      {editNameOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-navy-900 rounded-3xl max-w-sm w-full p-6 shadow-elevated border border-slate-200 dark:border-navy-800">
            <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2">
              Update Profile Name
            </h3>
            <form onSubmit={handleSaveName} className="space-y-4">
              <div>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditNameOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingName}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  {isUpdatingName && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Action Modals */}
      <CreatePropertyModal
        isOpen={createPropertyOpen}
        onClose={() => setCreatePropertyOpen(false)}
        onSubmit={handleCreateProperty}
      />

      <EditPropertyModal
        isOpen={editPropertyOpen}
        property={selectedPropertyForEdit}
        onClose={() => {
          setEditPropertyOpen(false);
          setSelectedPropertyForEdit(null);
        }}
        onSubmit={handleUpdateProperty}
      />

      <PropertyDetailsModal
        isOpen={propertyDetailsOpen}
        property={selectedPropertyForDetails}
        units={dashboardData?.units || []}
        tenancies={dashboardData?.tenancies || []}
        onClose={() => {
          setPropertyDetailsOpen(false);
          setSelectedPropertyForDetails(null);
        }}
        onEditProperty={(prop) => {
          setSelectedPropertyForEdit(prop);
          setEditPropertyOpen(true);
        }}
        onAddUnit={(prop) => {
          setUnitModalTargetProperty(prop);
          setAddUnitOpen(true);
        }}
        onEditUnit={(unit) => {
          setSelectedUnitForEdit(unit);
          setEditUnitOpen(true);
        }}
        onDeleteUnit={handleDeleteUnit}
        onToggleArchive={handleToggleArchive}
      />

      <AddUnitModal
        isOpen={addUnitOpen}
        onClose={() => {
          setAddUnitOpen(false);
          setUnitModalTargetProperty(null);
        }}
        properties={unitModalTargetProperty ? [unitModalTargetProperty] : (dashboardData?.properties || [])}
        onSubmit={handleAddUnit}
      />

      <EditUnitModal
        isOpen={editUnitOpen}
        unit={selectedUnitForEdit}
        onClose={() => {
          setEditUnitOpen(false);
          setSelectedUnitForEdit(null);
        }}
        onSubmit={handleUpdateUnit}
      />

      <CreateInvitationModal
        isOpen={createInvitationOpen}
        properties={dashboardData?.properties.filter(p => !p.is_archived) || []}
        units={dashboardData?.units || []}
        onClose={() => setCreateInvitationOpen(false)}
        onSubmit={handleCreateInvitation}
      />

      <TenancyDetailsModal
        isOpen={tenancyDetailsOpen}
        tenancy={selectedTenancyForDetails}
        units={dashboardData?.units || []}
        onClose={() => {
          setTenancyDetailsOpen(false);
          setSelectedTenancyForDetails(null);
        }}
        onTerminate={handleTerminateTenancy}
      />

      <ConnectTenantModal
        isOpen={connectTenantOpen}
        onClose={() => setConnectTenantOpen(false)}
        properties={dashboardData?.properties.filter(p => !p.is_archived) || []}
        units={dashboardData?.units || []}
        onSubmit={handleConnectTenant}
        onGenerateInvite={handleCreateInvitation}
      />

      <LandlordRecordPaymentModal
        isOpen={recordPaymentOpen}
        onClose={() => setRecordPaymentOpen(false)}
        tenancies={dashboardData?.tenancies || []}
        onSubmit={handleRecordPayment}
      />

      <CreateUtilityInvoiceModal
        isOpen={createUtilityOpen}
        onClose={() => setCreateUtilityOpen(false)}
        tenancies={dashboardData?.tenancies || []}
        onSubmit={handleCreateUtilityBill}
      />

      <UploadDocumentModal
        isOpen={uploadDocOpen}
        onClose={() => setUploadDocOpen(false)}
        tenancyId={dashboardData?.tenancies[0]?.id || ''}
        tenancies={dashboardData?.tenancies || []}
        onSubmit={handleUploadDocument}
      />

      <RecordDepositDeductionModal
        isOpen={recordDeductionOpen}
        onClose={() => setRecordDeductionOpen(false)}
        tenancies={dashboardData?.tenancies || []}
        securityDeposits={dashboardData?.securityDeposits || []}
        onSubmit={handleRecordDepositDeduction}
      />

      <RecordDepositRefundModal
        isOpen={recordRefundOpen}
        onClose={() => setRecordRefundOpen(false)}
        tenancies={dashboardData?.tenancies || []}
        securityDeposits={dashboardData?.securityDeposits || []}
        onSubmit={handleRecordDepositRefund}
      />

      <ReversePaymentModal
        isOpen={reversePaymentOpen}
        onClose={() => {
          setReversePaymentOpen(false);
          setSelectedTransactionForReversal(null);
        }}
        transaction={selectedTransactionForReversal}
        onSubmit={handleReversePayment}
      />

      <PayUtilityBillModal
        isOpen={payUtilityModalOpen}
        onClose={() => {
          setPayUtilityModalOpen(false);
          setSelectedBillForPayment(null);
        }}
        bill={selectedBillForPayment}
        tenancyId={selectedBillForPayment?.tenancy_id || ''}
        isLandlord={true}
        onSubmit={handlePayUtility}
      />

      {/* COMPLAINT DETAILS, AUDIT TIMELINE & DISCUSSION MODAL */}
      <ComplaintDetailsModal
        isOpen={ticketDetailsOpen}
        onClose={() => {
          setTicketDetailsOpen(false);
          setSelectedTicketId(null);
        }}
        ticketId={selectedTicketId}
        currentUserId={user?.id || ''}
        currentUserRole="landlord"
        onTicketUpdated={loadData}
      />

    </div>
  );
};
