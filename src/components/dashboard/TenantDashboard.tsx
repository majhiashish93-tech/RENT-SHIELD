import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Receipt, 
  Zap, 
  Wrench, 
  FileText, 
  CheckCircle2, 
  Clock, 
  Plus, 
  Eye, 
  LogOut, 
  Sun,
  Moon,
  Sparkles,
  User,
  Shield,
  AlertCircle,
  RefreshCw,
  CreditCard,
  Activity,
  Check,
  Search,
  Paperclip,
  ChevronRight,
  Archive,
  RotateCcw,
  Trash2
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import type { 
  RentRecord, 
  RentalDocument,
  TenantDashboardData,
  UtilityBill,
  PaymentMethod,
  TicketCategory,
  TicketPriority,
  DbDocumentType
} from '../../types';
import { 
  fetchTenantDashboardData, 
  recordRentPayment, 
  payUtilityBill, 
  registerTenantLease,
  formatINR, 
  formatDateIN 
} from '../../services/tenantService';
import {
  uploadPrivateRentalDocument,
  archiveRentalDocument,
  deleteNonHistoricalDocument,
  isHistoricalDocumentType,
  mapDocTypeToCategory,
} from '../../services/documentNotificationService';
import { createMaintenanceComplaint } from '../../services/maintenanceService';
import { NotificationCenter } from './NotificationCenter';
import { RecordPaymentModal } from './RecordPaymentModal';
import { SubmitTicketModal } from './SubmitTicketModal';
import { ComplaintDetailsModal } from './ComplaintDetailsModal';
import { UploadDocumentModal } from './UploadDocumentModal';
import { RegisterRentalModal } from './RegisterRentalModal';
import { TenantEmptyState } from './TenantEmptyState';
import { PayUtilityBillModal } from './PayUtilityBillModal';

interface TenantDashboardProps {
  onBackToHome: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onViewDocument: (doc: RentalDocument) => void;
  onOpenReceipt: (record: RentRecord) => void;
}

export const TenantDashboard: React.FC<TenantDashboardProps> = ({
  onBackToHome,
  theme,
  onToggleTheme,
  onViewDocument,
  onOpenReceipt,
}) => {
  const { profile, user, signOut, updateProfileName } = useAuth();
  
  // Tab state
  const [activeTab, setActiveTab] = useState<'ledger' | 'utility' | 'tickets' | 'documents' | 'deposit' | 'activity' | 'profile'>('ledger');
  
  // Real database state
  const [dashboardData, setDashboardData] = useState<TenantDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'paid' | 'pending' | 'overdue'>('all');
  const [ticketFilter, setTicketFilter] = useState<'all' | 'Submitted' | 'In Progress' | 'Resolved' | 'Reopened'>('all');
  const [ticketCategoryFilter, setTicketCategoryFilter] = useState<string>('all');
  const [ticketSearchQuery, setTicketSearchQuery] = useState('');
  const [docArchiveFilter, setDocArchiveFilter] = useState<'active' | 'archived'>('active');

  // Modals
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [ticketDetailsOpen, setTicketDetailsOpen] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [documentModalOpen, setDocumentModalOpen] = useState(false);
  const [registerRentalModalOpen, setRegisterRentalModalOpen] = useState(false);
  const [payUtilityModalOpen, setPayUtilityModalOpen] = useState(false);
  const [selectedBillForPayment, setSelectedBillForPayment] = useState<UtilityBill | null>(null);
  const [editNameOpen, setEditNameOpen] = useState(false);
  const [newName, setNewName] = useState(profile?.full_name || '');
  const [isUpdatingName, setIsUpdatingName] = useState(false);

  const [fallbackBillingMonth] = useState(() => new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date()));

  // Notifications / Toasts
  const [notification, setNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const loadData = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    setLoadError(null);

    const { data, error } = await fetchTenantDashboardData(user.id);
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

    fetchTenantDashboardData(user.id).then(({ data, error }) => {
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

  // Handle Registering Real Tenant Lease Contract
  const handleRegisterLease = async (params: {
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
  }) => {
    if (!user?.id) return { success: false, error: 'User not signed in' };
    setIsLoading(true);
    const res = await registerTenantLease({
      tenantId: user.id,
      ...params,
    });
    if (res.error) {
      showToast(`Error: ${res.error}`);
      setIsLoading(false);
      return { success: false, error: res.error };
    } else {
      setDashboardData(res.data);
      setIsLoading(false);
      showToast('Rental agreement registered successfully in Supabase!');
      return { success: true };
    }
  };

  // Handlers for quick actions
  const handleRecordPayment = async (params: {
    tenancyId: string;
    billingPeriod: string;
    amountDue: number;
    amountPaid: number;
    paymentMethod: PaymentMethod;
    transactionRef: string;
    paymentDate: string;
    notes: string;
  }) => {
    if (!user?.id) return { success: false, error: 'User not signed in' };
    const res = await recordRentPayment({
      ...params,
      userId: user.id,
    });
    if (res.error) {
      return { success: false, error: res.error };
    }
    await loadData();
    showToast(`Payment of ${formatINR(params.amountPaid)} recorded with receipt ${res.data?.receipt_number}`);
    return { success: true };
  };

  const handleCreateTicket = async (params: {
    tenancyId: string;
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
    attachmentFile?: File | null;
  }) => {
    if (!user?.id) return { success: false, error: 'User not signed in' };
    const res = await createMaintenanceComplaint({
      ...params,
      userId: user.id,
      landlordId: dashboardData?.landlord?.id,
    });
    if (res.error) {
      return { success: false, error: res.error };
    }
    await loadData();
    showToast(`Complaint #${res.data?.ticket_number} dispatched to property manager`);
    return { success: true };
  };

  const handleUploadDocument = async (params: {
    tenancyId: string;
    propertyId?: string | null;
    name: string;
    documentType: DbDocumentType;
    file: File;
    notes?: string;
  }) => {
    if (!user?.id) return { success: false, error: 'User not signed in' };
    const res = await uploadPrivateRentalDocument({
      tenancyId: params.tenancyId,
      propertyId: params.propertyId || dashboardData?.property?.id || null,
      uploadedBy: user.id,
      recipientUserId: dashboardData?.landlord?.id || null,
      name: params.name,
      documentType: params.documentType,
      file: params.file,
      notes: params.notes,
    });
    if (res.error) {
      return { success: false, error: res.error };
    }
    await loadData();
    showToast(`Document "${params.name}" securely uploaded to private vault`);
    return { success: true };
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

  const handlePayBill = (bill: UtilityBill) => {
    setSelectedBillForPayment(bill);
    setPayUtilityModalOpen(true);
  };

  const handlePayUtilitySubmit = async (params: {
    billId: string;
    amountPaid: number;
    paymentMethod: PaymentMethod;
    transactionRef: string;
    notes?: string;
  }) => {
    if (!user?.id || !dashboardData?.tenancy) return;
    const res = await payUtilityBill({
      billId: params.billId,
      userId: user.id,
      tenancyId: dashboardData.tenancy.id,
      amountPaid: params.amountPaid,
      paymentMethod: params.paymentMethod,
      paymentRef: params.transactionRef,
      notes: params.notes,
    });
    if (res.error) {
      showToast(`Error settling bill: ${res.error}`);
      throw new Error(res.error);
    } else {
      await loadData();
      showToast(`Utility payment of ${formatINR(params.amountPaid)} recorded with receipt.`);
      setPayUtilityModalOpen(false);
      setSelectedBillForPayment(null);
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
      showToast('Profile name updated in database.');
    } else {
      showToast(res.error || 'Failed to update name.');
    }
  };

  const displayName = profile?.full_name || user?.user_metadata?.full_name || 'Valued Tenant';
  const displayEmail = profile?.email || user?.email || 'tenant@rentshield.com';

  const tenancy = dashboardData?.tenancy;
  const property = dashboardData?.property;
  const landlord = dashboardData?.landlord;
  const rentPayments = dashboardData?.rentPayments || [];
  const utilityBills = dashboardData?.utilityBills || [];
  const deposit = dashboardData?.securityDeposit;
  const tickets = dashboardData?.tickets || [];
  const documents = dashboardData?.documents || [];
  const activities = dashboardData?.activities || [];

  // Derived metrics from real database records
  const currentRentPayment = rentPayments.find(p => p.status === 'pending' || p.status === 'overdue' || p.status === 'partially_paid') || rentPayments[0];
  const totalPaidRent = rentPayments.reduce((sum, p) => sum + Number(p.amount_paid || 0), 0);
  const totalPendingRent = rentPayments.reduce((sum, p) => sum + Math.max(0, Number(p.amount_due) - Number(p.amount_paid || 0)), 0);
  const totalPendingUtilities = utilityBills
    .filter(b => b.status !== 'paid')
    .reduce((sum, b) => sum + Math.max(0, Number(b.amount) - Number(b.amount_paid || 0)), 0);
  const activeTicketsCount = tickets.filter(t => t.status !== 'Resolved').length;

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
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight text-navy-900 dark:text-white">
                  Rent<span className="text-teal-600 dark:text-teal-400">Shield</span>
                </span>
                <span className="ml-2 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded">
                  Tenant Portal
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Notification Center */}
            {user?.id && (
              <NotificationCenter
                userId={user.id}
                role="tenant"
                tenancyId={tenancy?.id || null}
                onNavigateTab={(tab) => {
                  if (['ledger', 'utility', 'tickets', 'documents', 'deposit', 'activity', 'profile'].includes(tab)) {
                    setActiveTab(tab as typeof activeTab);
                  }
                }}
                onToast={showToast}
              />
            )}

            {/* Refresh Data Button */}
            <button
              onClick={loadData}
              disabled={isLoading}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 transition-all border border-slate-200/80 dark:border-navy-700"
              title="Refresh database records"
              aria-label="Refresh records"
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

            {/* User Profile Pill */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-navy-800 rounded-xl border border-slate-200/60 dark:border-navy-700">
              <div className="w-6 h-6 rounded-full bg-teal-500/20 text-teal-700 dark:text-teal-300 flex items-center justify-center text-xs font-bold">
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

      {/* Error Alert Strip */}
      {loadError && (
        <div className="bg-rose-50 dark:bg-rose-950/60 border-b border-rose-200 dark:border-rose-800 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-2 max-w-4xl mx-auto w-full">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>Failed to load database records: {loadError}</span>
            <button
              onClick={loadData}
              className="ml-auto underline font-bold hover:text-rose-900 dark:hover:text-white"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full space-y-6">

        {/* LOADING SKELETON */}
        {isLoading && !dashboardData && (
          <div className="space-y-6 animate-pulse">
            <div className="h-44 bg-slate-200 dark:bg-navy-850 rounded-2xl" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="h-24 bg-slate-200 dark:bg-navy-850 rounded-xl" />
              <div className="h-24 bg-slate-200 dark:bg-navy-850 rounded-xl" />
              <div className="h-24 bg-slate-200 dark:bg-navy-850 rounded-xl" />
              <div className="h-24 bg-slate-200 dark:bg-navy-850 rounded-xl" />
            </div>
            <div className="h-80 bg-slate-200 dark:bg-navy-850 rounded-2xl" />
          </div>
        )}

        {/* EMPTY STATE: NO ACTIVE TENANCY */}
        {!isLoading && (!tenancy || !property) && (
          <TenantEmptyState
            userName={displayName}
            userEmail={displayEmail}
            onRefresh={loadData}
            onRegisterRental={() => setRegisterRentalModalOpen(true)}
          />
        )}

        {/* ACTIVE TENANCY LOADED FROM SUPABASE */}
        {!isLoading && tenancy && property && (
          <>
            {/* Welcome & Tenancy Contract Header */}
            <div className="bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 text-white rounded-2xl p-6 sm:p-8 shadow-card relative overflow-hidden border border-navy-800">
              <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-teal-500/5 blur-3xl pointer-events-none" />
              
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold border border-teal-500/30">
                      <Sparkles className="w-3 h-3 text-teal-400" />
                      <span>Verified Tenancy &bull; Active Lease</span>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/40 uppercase tracking-wider">
                      Database Connected
                    </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-2">
                    Welcome back, {displayName}
                  </h1>

                  <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
                    Leased at <span className="font-semibold text-teal-300">{property.name} ({property.unit_number})</span>, {property.address}, {property.city} - {property.pincode}.
                    Landlord: <span className="font-semibold text-white">{landlord?.full_name || 'Assigned Landlord'}</span>.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    onClick={() => setPaymentModalOpen(true)}
                    className="px-4 py-2.5 bg-teal-500 hover:bg-teal-400 text-navy-950 font-bold text-xs rounded-xl shadow transition-all flex items-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Record Rent Payment</span>
                  </button>
                  <button
                    onClick={() => setTicketModalOpen(true)}
                    className="px-4 py-2.5 bg-navy-800 hover:bg-navy-700 text-white font-semibold text-xs rounded-xl border border-navy-700 transition-all flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4 text-teal-400" />
                    <span>Submit Complaint</span>
                  </button>
                </div>
              </div>

              {/* Four Core Metric Cards (100% Derived from Database) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-navy-800/80">
                <div>
                  <p className="text-[11px] text-slate-400 font-medium">Rent Paid (To Date)</p>
                  <p className="text-lg font-bold text-emerald-400 mt-0.5">{formatINR(totalPaidRent)}</p>
                  <p className="text-[10px] text-teal-300">
                    {property?.unit_number ? (property.unit_number.toLowerCase().startsWith('unit') ? property.unit_number : `Unit ${property.unit_number}`) : 'Unit 1'} &bull; {formatINR(tenancy.rent_amount)}/mo
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-slate-400 font-medium">Pending Rent Dues</p>
                  <p className="text-lg font-bold mt-0.5">
                    {totalPendingRent > 0 ? (
                      <span className="text-amber-400">{formatINR(totalPendingRent)}</span>
                    ) : (
                      <span className="text-emerald-400">₹0 Settled</span>
                    )}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {totalPendingRent > 0 
                      ? (currentRentPayment ? `${currentRentPayment.billing_period} Due` : 'Balance outstanding')
                      : 'All payments cleared'}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-slate-400 font-medium">Pending Utility Bills</p>
                  <p className="text-lg font-bold text-white mt-0.5">{formatINR(totalPendingUtilities)}</p>
                  <p className="text-[10px] text-slate-400">
                    {utilityBills.filter(b => b.status !== 'paid').length} unpaid bills
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-slate-400 font-medium">Security Deposit Vault</p>
                  <p className="text-lg font-bold text-teal-300 mt-0.5">
                    {formatINR(deposit ? Math.max(0, Number(deposit.deposit_amount) - Number(deposit.deductions_amount || 0) - Number(deposit.amount_returned || 0)) : (property?.security_deposit || 0))}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Status: <span className="capitalize font-semibold text-emerald-400">{deposit?.status || 'held'}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Dashboard Navigation Tabs */}
            <div className="flex border-b border-slate-200 dark:border-navy-800 overflow-x-auto space-x-2 scrollbar-none">
              <button
                onClick={() => setActiveTab('ledger')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'ledger'
                    ? 'border-teal-500 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Receipt className="w-4 h-4" />
                <span>Rent Ledger ({rentPayments.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('utility')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'utility'
                    ? 'border-teal-500 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>Utility Bills ({utilityBills.length})</span>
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
                <span>Maintenance Complaints ({activeTicketsCount > 0 ? `${activeTicketsCount} open` : tickets.length})</span>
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
                <span>Lease Documents ({documents.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('deposit')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'deposit'
                    ? 'border-teal-500 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>Deposit Protection</span>
              </button>

              <button
                onClick={() => setActiveTab('activity')}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'activity'
                    ? 'border-teal-500 text-teal-700 dark:text-teal-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Activity className="w-4 h-4" />
                <span>Activity Trail ({activities.length})</span>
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

            {/* TAB 1: RENT LEDGER */}
            {activeTab === 'ledger' && (
              <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <span>Official Tenancy Ledger</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                        {rentPayments.length} Records
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Real-time database records stamped with payment reference tokens
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Status filter */}
                    <div className="flex bg-slate-100 dark:bg-navy-800 p-1 rounded-xl text-xs font-semibold">
                      {(['all', 'paid', 'pending', 'overdue'] as const).map(filter => (
                        <button
                          key={filter}
                          onClick={() => setLedgerFilter(filter)}
                          className={`px-2.5 py-1 rounded-lg capitalize transition-colors ${
                            ledgerFilter === filter
                              ? 'bg-white dark:bg-navy-900 text-teal-600 dark:text-teal-400 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => setPaymentModalOpen(true)}
                      className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Record Payment</span>
                    </button>
                  </div>
                </div>

                {rentPayments.length === 0 ? (
                  <div className="p-12 text-center text-slate-500 dark:text-slate-400 text-xs">
                    No rent payments recorded yet. Click "Record Payment" to add your first transaction.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-navy-850 border-b border-slate-200 dark:border-navy-800 text-slate-600 dark:text-slate-300 font-bold">
                          <th className="py-3 px-4">Billing Period</th>
                          <th className="py-3 px-4">Leased Unit &amp; Property</th>
                          <th className="py-3 px-4">Amount Due</th>
                          <th className="py-3 px-4">Amount Paid</th>
                          <th className="py-3 px-4">Pending Due</th>
                          <th className="py-3 px-4">Due Date</th>
                          <th className="py-3 px-4">Payment Method</th>
                          <th className="py-3 px-4">Reference / UTR</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-navy-800 text-slate-700 dark:text-slate-300">
                        {rentPayments
                          .filter(p => {
                            if (ledgerFilter === 'all') return true;
                            if (ledgerFilter === 'paid') return p.status === 'paid';
                            if (ledgerFilter === 'pending') return p.status === 'pending' || p.status === 'partially_paid';
                            if (ledgerFilter === 'overdue') return p.status === 'overdue';
                            return true;
                          })
                          .map((record) => {
                            const unitLabel = property?.unit_number ? (property.unit_number.toLowerCase().startsWith('unit') ? property.unit_number : `Unit ${property.unit_number}`) : 'Unit 1';
                            const pendingDue = Math.max(0, Number(record.amount_due) - Number(record.amount_paid || 0));

                            return (
                              <tr key={record.id} className="hover:bg-slate-50/70 dark:hover:bg-navy-850/60 transition-colors">
                                <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                                  {record.billing_period}
                                </td>
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="px-2 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 font-extrabold text-xs border border-teal-200 dark:border-teal-800">
                                      {unitLabel}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{property?.name || 'Property'}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                                    {property?.city || 'Bangalore'} {property?.address ? `• ${property.address}` : ''}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                                  {formatINR(record.amount_due)}
                                </td>
                                <td className="py-3.5 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                                  {formatINR(record.amount_paid || 0)}
                                </td>
                                <td className="py-3.5 px-4 font-bold">
                                  {pendingDue > 0 ? (
                                    <span className="text-amber-600 dark:text-amber-400">{formatINR(pendingDue)}</span>
                                  ) : (
                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">₹0 (Paid)</span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                                  {formatDateIN(record.due_date)}
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className="inline-flex items-center gap-1">
                                    {record.payment_method || 'UPI'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                  {record.transaction_ref || '—'}
                                </td>
                                <td className="py-3.5 px-4">
                                  {record.status === 'paid' ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500" />
                                      <span>Paid</span>
                                    </span>
                                  ) : record.status === 'partially_paid' ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                                      <Clock className="w-2.5 h-2.5 text-blue-500" />
                                      <span>Partially Paid</span>
                                    </span>
                                  ) : record.status === 'overdue' ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                                      <AlertCircle className="w-2.5 h-2.5 text-rose-500" />
                                      <span>{Number(record.amount_paid || 0) > 0 ? 'Overdue (Partial)' : 'Overdue'}</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                      <Clock className="w-2.5 h-2.5 text-amber-500" />
                                      <span>Pending</span>
                                    </span>
                                  )}
                                </td>
                              <td className="py-3.5 px-4 text-right">
                                {record.receipt_number ? (
                                  <button
                                    onClick={() => onOpenReceipt({
                                      id: record.id,
                                      month: record.billing_period,
                                      rentAmount: record.amount_paid,
                                      utilityAmount: 0,
                                      total: record.amount_paid,
                                      dueDate: record.due_date,
                                      status: record.status === 'paid' ? 'Paid' : record.status === 'partially_paid' ? 'Partially Paid' : record.status === 'overdue' ? 'Overdue' : 'Upcoming',
                                      receiptId: record.receipt_number || 'RSH-RECEIPT',
                                      paymentMethod: record.payment_method || 'UPI',
                                      propertyName: property?.name || 'Property',
                                      unitNumber: property?.unit_number || 'Unit 1',
                                      address: property?.address ? `${property.address}, ${property.city || ''}` : 'Rental Unit Address',
                                      tenantName: displayName,
                                      tenantEmail: displayEmail,
                                      landlordName: landlord?.full_name || 'Landlord',
                                      landlordEmail: landlord?.email || '',
                                      paymentDate: record.payment_date ? formatDateIN(record.payment_date) : undefined,
                                      transactionRef: record.transaction_ref,
                                      notes: record.notes,
                                      recordedBy: 'Tenant / Landlord Record',
                                    })}
                                    className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline font-bold text-xs"
                                  >
                                    <Receipt className="w-3.5 h-3.5" />
                                    <span>{record.receipt_number}</span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => setPaymentModalOpen(true)}
                                    className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline"
                                  >
                                    Pay Now
                                  </button>
                                )}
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

            {/* TAB 2: UTILITY BILLS */}
            {activeTab === 'utility' && (
              <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">Metered Utility & Maintenance Invoices</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Electricity, municipal water, and society dues linked to your unit
                    </p>
                  </div>
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Pending Total: <span className="font-bold text-teal-600 dark:text-teal-400">{formatINR(totalPendingUtilities)}</span>
                  </div>
                </div>

                {utilityBills.length === 0 ? (
                  <div className="p-12 text-center text-slate-500 dark:text-slate-400 text-xs">
                    No utility bills logged yet for this tenancy.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-navy-800">
                    {utilityBills.map((bill) => (
                      <div key={bill.id} className="p-4 sm:p-5 flex items-center justify-between flex-wrap gap-4 hover:bg-slate-50/50 dark:hover:bg-navy-850/40 transition-colors">
                        <div className="flex items-center gap-3.5">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                            bill.utility_type === 'electricity'
                              ? 'bg-amber-500/10 text-amber-500'
                              : bill.utility_type === 'water'
                              ? 'bg-blue-500/10 text-blue-500'
                              : 'bg-teal-500/10 text-teal-500'
                          }`}>
                            <Zap className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm text-slate-900 dark:text-white capitalize">
                                {bill.utility_type} Bill
                              </h4>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                                ({bill.provider_name || 'Utility Board'})
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Billing Cycle: {bill.billing_period} &bull; Due: {formatDateIN(bill.due_date)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-base font-bold text-slate-900 dark:text-white">
                              {formatINR(bill.amount)}
                            </p>
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              bill.status === 'paid'
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                            }`}>
                              {bill.status}
                            </span>
                          </div>

                          {bill.status !== 'paid' && (
                            <button
                              onClick={() => handlePayBill(bill)}
                              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
                            >
                              Settle Bill
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: MAINTENANCE TICKETS & COMPLAINTS */}
            {activeTab === 'tickets' && (
              <div className="space-y-4">
                {/* Header & Controls Panel */}
                <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                        <span>Maintenance Complaints &amp; Repairs</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                          {tickets.length} Registered
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Official repair tickets dispatched directly to property management with audit timeline
                      </p>
                    </div>

                    <button
                      onClick={() => setTicketModalOpen(true)}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>File New Complaint</span>
                    </button>
                  </div>

                  {/* Filter Toolbar: Search + Status + Category */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-navy-800">
                    
                    {/* Search */}
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={ticketSearchQuery}
                        onChange={(e) => setTicketSearchQuery(e.target.value)}
                        placeholder="Search ticket #, title, category..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Status Pills */}
                      <div className="flex bg-slate-100 dark:bg-navy-800 p-1 rounded-xl text-xs font-semibold overflow-x-auto">
                        {(['all', 'Submitted', 'In Progress', 'Resolved', 'Reopened'] as const).map(filter => (
                          <button
                            key={filter}
                            onClick={() => setTicketFilter(filter)}
                            className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-colors ${
                              ticketFilter === filter
                                ? 'bg-white dark:bg-navy-900 text-teal-600 dark:text-teal-400 shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {filter}
                          </button>
                        ))}
                      </div>

                      {/* Category Selector */}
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
                        <option value="HVAC">HVAC / AC</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                  </div>
                </div>

                {/* Complaint Cards Grid */}
                {(() => {
                  const filteredTickets = tickets.filter(t => {
                    if (ticketFilter !== 'all') {
                      if (ticketFilter === 'Submitted' && (t.status === 'Submitted' || t.status === 'Reported')) {
                        // match
                      } else if (t.status !== ticketFilter) {
                        return false;
                      }
                    }

                    if (ticketCategoryFilter !== 'all' && t.category.toLowerCase() !== ticketCategoryFilter.toLowerCase()) {
                      return false;
                    }

                    if (ticketSearchQuery.trim()) {
                      const q = ticketSearchQuery.toLowerCase();
                      const matchNum = t.ticket_number?.toLowerCase().includes(q);
                      const matchTitle = t.title?.toLowerCase().includes(q);
                      const matchDesc = t.description?.toLowerCase().includes(q);
                      const matchCat = t.category?.toLowerCase().includes(q);
                      if (!matchNum && !matchTitle && !matchDesc && !matchCat) return false;
                    }

                    return true;
                  });

                  if (filteredTickets.length === 0) {
                    return (
                      <div className="bg-white dark:bg-navy-900 rounded-2xl p-12 text-center text-slate-500 dark:text-slate-400 text-xs border border-slate-200 dark:border-navy-800">
                        <Wrench className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
                        <p className="font-bold text-slate-700 dark:text-slate-300 text-sm mb-1">
                          {tickets.length === 0 ? 'Zero Complaints Recorded' : 'No matching complaints found'}
                        </p>
                        <p className="text-xs max-w-sm mx-auto mb-4">
                          {tickets.length === 0
                            ? 'Your leased unit is in good condition. If any maintenance issues arise, file a complaint anytime.'
                            : 'Try adjusting your search query, category, or status filter.'}
                        </p>
                        {tickets.length === 0 && (
                          <button
                            onClick={() => setTicketModalOpen(true)}
                            className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                          >
                            File First Complaint
                          </button>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredTickets.map((t) => (
                        <div
                          key={t.id}
                          onClick={() => {
                            setSelectedTicketId(t.id);
                            setTicketDetailsOpen(true);
                          }}
                          className="bg-white dark:bg-navy-900 rounded-2xl p-5 shadow-card border border-slate-200 dark:border-navy-800 space-y-3.5 hover:border-teal-500/50 hover:shadow-elevated transition-all cursor-pointer group relative overflow-hidden"
                        >
                          {/* Top Bar: Reference + Badges */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-extrabold text-teal-600 dark:text-teal-400 group-hover:underline">
                              #{t.ticket_number}
                            </span>
                            
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {/* Priority */}
                              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                                t.priority === 'Urgent'
                                  ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
                                  : t.priority === 'High'
                                  ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900'
                                  : 'bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300'
                              }`}>
                                {t.priority}
                              </span>

                              {/* Status */}
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                t.status === 'Resolved'
                                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                  : t.status === 'In Progress'
                                  ? 'bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800'
                                  : t.status === 'Reopened'
                                  ? 'bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800'
                                  : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                              }`}>
                                {t.status === 'Reported' ? 'Submitted' : t.status}
                              </span>
                            </div>
                          </div>

                          {/* Title & Description */}
                          <div>
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                              {t.title}
                            </h4>
                            {t.description && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                                {t.description}
                              </p>
                            )}
                          </div>

                          {/* Unit info & Attachment pills */}
                          <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-navy-800 font-semibold text-slate-700 dark:text-slate-300">
                              {t.category}
                            </span>
                            <span>&bull;</span>
                            <span>Reported {formatDateIN(t.reported_date)}</span>
                            {t.photos_count > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                                <Paperclip className="w-3 h-3" />
                                <span>Attached Photo</span>
                              </span>
                            )}
                          </div>

                          {/* Bottom Action Footer */}
                          <div className="pt-3 border-t border-slate-100 dark:border-navy-800 flex items-center justify-between text-xs font-semibold text-teal-600 dark:text-teal-400">
                            <span className="text-[11px] text-slate-400 font-normal">
                              {t.status === 'Resolved' ? 'Verified by landlord' : t.estimated_resolution || 'Under review'}
                            </span>
                            <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                              <span>Timeline &amp; Discussion</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB 4: RENTAL DOCUMENTS */}
            {activeTab === 'documents' && (() => {
              const visibleDocs = documents.filter(d => docArchiveFilter === 'archived' ? Boolean(d.is_archived) : !d.is_archived);
              const archivedCount = documents.filter(d => Boolean(d.is_archived)).length;

              return (
                <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 overflow-hidden">
                  <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">Private Vault Documents &amp; Contracts</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Stored in private Supabase Storage • Accessed only via short-lived signed URLs
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex bg-slate-100 dark:bg-navy-800 p-0.5 rounded-xl text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => setDocArchiveFilter('active')}
                          className={`px-2.5 py-1 rounded-lg transition-colors ${docArchiveFilter === 'active' ? 'bg-white dark:bg-navy-900 text-teal-600 dark:text-teal-400 shadow-xs' : 'text-slate-600 dark:text-slate-400'}`}
                        >
                          Active ({documents.length - archivedCount})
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
                        onClick={() => setDocumentModalOpen(true)}
                        className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Upload Document</span>
                      </button>
                    </div>
                  </div>

                  {visibleDocs.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 dark:text-slate-400 text-xs">
                      {docArchiveFilter === 'archived'
                        ? 'No archived documents yet.'
                        : 'No active documents uploaded yet. Upload your lease agreement, receipts, or utility bills securely.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-navy-800">
                      {visibleDocs.map((doc) => {
                        const isProtected = isHistoricalDocumentType(doc.document_type);
                        const canDelete = !isProtected && (!doc.uploaded_by || doc.uploaded_by === user?.id);

                        return (
                          <div key={doc.id} className="p-4 sm:p-5 flex items-center justify-between flex-wrap gap-4 hover:bg-slate-50/50 dark:hover:bg-navy-850/40 transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                                <FileText className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                                    {doc.name}
                                  </h4>
                                  {doc.is_verified && (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded">
                                      <Check className="w-2.5 h-2.5" />
                                      <span>Verified</span>
                                    </span>
                                  )}
                                  {isProtected && (
                                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300">
                                      Historical Record
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  {mapDocTypeToCategory(doc.document_type)} • {doc.file_size || '—'} • Uploaded {formatDateIN(doc.upload_date)}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                onClick={() => onViewDocument({
                                  id: doc.id,
                                  name: doc.name,
                                  category: mapDocTypeToCategory(doc.document_type),
                                  fileSize: doc.file_size || '—',
                                  uploadDate: formatDateIN(doc.upload_date),
                                  parties: [displayName, landlord?.full_name || 'Landlord'],
                                  isVerified: doc.is_verified,
                                  storagePath: doc.storage_path,
                                  mimeType: doc.mime_type,
                                  originalFilename: doc.original_filename,
                                  isArchived: doc.is_archived,
                                  notes: doc.notes,
                                })}
                                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-navy-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 flex items-center gap-1.5 transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5 text-teal-500" />
                                <span>View / Download</span>
                              </button>
                              {(!doc.uploaded_by || doc.uploaded_by === user?.id) && (
                                <button
                                  onClick={() => void handleToggleArchiveDoc(doc.id, Boolean(doc.is_archived))}
                                  className="p-1.5 rounded-lg border border-slate-200 dark:border-navy-700 text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
                                  title={doc.is_archived ? 'Restore document' : 'Archive document (preserves record)'}
                                >
                                  {doc.is_archived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                                </button>
                              )}
                              {canDelete && (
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

            {/* TAB 5: DEPOSIT PROTECTION VAULT */}
            {activeTab === 'deposit' && (
              <div className="space-y-6">
                <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-slate-900 dark:text-white">
                        Security Deposit Custody &amp; Returns
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Tenancy agreement deposit ledger tracking original funds held, itemized deductions, and return disbursements
                      </p>
                    </div>
                  </div>

                  <div className="mb-4 p-3 rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200 dark:border-navy-800 text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-teal-500 shrink-0" />
                    <span>
                      <strong>Custody Disclosure:</strong> Security deposits are held directly by the property owner under your rental contract terms. RentShield tracks an unalterable audit ledger of all recorded deductions and refunds.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-navy-800">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Initial Deposit</p>
                      <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                        {formatINR(deposit?.deposit_amount ?? (property?.security_deposit || 0))}
                      </p>
                      <p className="text-[10px] text-teal-500 mt-0.5">Lease agreement baseline</p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Deductions Recorded</p>
                      <p className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-1">
                        {formatINR(deposit?.deductions_amount || 0)}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Itemized damage deductions</p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Refunds Disbursed</p>
                      <p className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                        {formatINR(deposit?.amount_returned || 0)}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Returned to tenant</p>
                    </div>

                    <div className="p-4 rounded-xl bg-teal-50/50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60">
                      <p className="text-xs text-teal-800 dark:text-teal-300">Remaining Balance</p>
                      <p className="text-xl font-bold text-teal-600 dark:text-teal-400 mt-1">
                        {formatINR(Math.max(0, (deposit?.deposit_amount ?? (property?.security_deposit || 0)) - (deposit?.deductions_amount || 0) - (deposit?.amount_returned || 0)))}
                      </p>
                      <p className="text-[10px] text-teal-700 dark:text-teal-300 mt-0.5">
                        Ref: {deposit?.bank_guarantee_ref || 'DEP-LEDGER-RECORD'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 p-6">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-2">
                    Itemized Deductions &amp; Return Ledger
                  </h4>
                  {(!deposit?.deduction_records || deposit.deduction_records.length === 0) && (!deposit?.amount_returned || deposit.amount_returned === 0) ? (
                    <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-navy-950 rounded-xl">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto mb-1.5" />
                      <span>Zero deductions recorded. Your full deposit balance remains intact in the landlord's custody ledger.</span>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-navy-800">
                      {deposit?.deduction_records?.map((d, i) => (
                        <div key={`ded-${i}`} className="py-3 flex justify-between items-center text-xs">
                          <div>
                            <span className="font-medium text-slate-800 dark:text-slate-200 block">{d.reason}</span>
                            <span className="text-[10px] text-slate-400">Date: {d.date} &bull; Recorded By Landlord</span>
                          </div>
                          <span className="font-bold text-rose-600">-{formatINR(d.amount)}</span>
                        </div>
                      ))}
                      {Number(deposit?.amount_returned || 0) > 0 && (
                        <div className="py-3 flex justify-between items-center text-xs">
                          <div>
                            <span className="font-medium text-blue-700 dark:text-blue-300 block">Security Deposit Refund Disbursed</span>
                            <span className="text-[10px] text-slate-400">Transferred to tenant account</span>
                          </div>
                          <span className="font-bold text-blue-600">+{formatINR(deposit.amount_returned)}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 6: ACTIVITY LOGS & AUDIT TRAIL */}
            {activeTab === 'activity' && (
              <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Activity className="w-5 h-5 text-teal-500" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Verified Rental Activity Trail
                  </h3>
                </div>

                {activities.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No activity recorded yet for your account.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {activities.map((act) => (
                      <div key={act.id} className="flex items-start gap-3 text-xs border-l-2 border-teal-500 pl-3 py-1">
                        <div className="flex-1">
                          <p className="font-bold text-slate-900 dark:text-white">{act.action}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatDateIN(act.created_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 7: ACCOUNT PROFILE */}
            {activeTab === 'profile' && (
              <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 p-6 space-y-6">
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white mb-1">
                    Tenant Account Profile
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Identity managed and verified with Supabase Row Level Security
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
                  <div className="p-4 bg-slate-50 dark:bg-navy-950 rounded-xl border border-slate-200 dark:border-navy-800">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Full Name</p>
                    <p className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">{displayName}</p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-navy-950 rounded-xl border border-slate-200 dark:border-navy-800">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Registered Email</p>
                    <p className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">{displayEmail}</p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-navy-950 rounded-xl border border-slate-200 dark:border-navy-800">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Account Role</p>
                    <span className="inline-block mt-1 text-xs font-bold px-2 py-0.5 bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 rounded uppercase">
                      Tenant
                    </span>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-navy-950 rounded-xl border border-slate-200 dark:border-navy-800">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">User UUID</p>
                    <p className="font-mono text-xs text-slate-700 dark:text-slate-300 mt-0.5 truncate">{user?.id}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-navy-800">
                  <button
                    onClick={() => {
                      setNewName(displayName);
                      setEditNameOpen(true);
                    }}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
                  >
                    Edit Display Name
                  </button>
                </div>
              </div>
            )}
          </>
        )}

      </main>

      {/* MODAL 1: RECORD PAYMENT */}
      {dashboardData?.tenancy && (
        <RecordPaymentModal
          isOpen={paymentModalOpen}
          onClose={() => setPaymentModalOpen(false)}
          tenancyId={dashboardData.tenancy.id}
          defaultAmount={currentRentPayment?.amount_due || dashboardData.tenancy.rent_amount}
          defaultPeriod={currentRentPayment?.billing_period || fallbackBillingMonth}
          onSubmit={handleRecordPayment}
        />
      )}

      {/* MODAL 2: SUBMIT COMPLAINT */}
      {dashboardData?.tenancy && (
        <SubmitTicketModal
          isOpen={ticketModalOpen}
          onClose={() => setTicketModalOpen(false)}
          tenancyId={dashboardData.tenancy.id}
          unitLabel={`${property?.name || 'Unit'} - ${property?.unit_number || ''}`}
          onSubmit={handleCreateTicket}
        />
      )}

      {/* MODAL 2B: COMPLAINT DETAILS, TIMELINE & MESSAGES */}
      <ComplaintDetailsModal
        isOpen={ticketDetailsOpen}
        onClose={() => {
          setTicketDetailsOpen(false);
          setSelectedTicketId(null);
        }}
        ticketId={selectedTicketId}
        currentUserId={user?.id || ''}
        currentUserRole="tenant"
        onTicketUpdated={loadData}
      />

      {/* MODAL 3: UPLOAD DOCUMENT */}
      {dashboardData?.tenancy && (
        <UploadDocumentModal
          isOpen={documentModalOpen}
          onClose={() => setDocumentModalOpen(false)}
          tenancyId={dashboardData.tenancy.id}
          onSubmit={handleUploadDocument}
        />
      )}

      {/* MODAL: REGISTER RENTAL LEASE */}
      <RegisterRentalModal
        isOpen={registerRentalModalOpen}
        onClose={() => setRegisterRentalModalOpen(false)}
        onSubmit={handleRegisterLease}
      />

      {/* MODAL: PAY UTILITY BILL */}
      <PayUtilityBillModal
        isOpen={payUtilityModalOpen}
        onClose={() => {
          setPayUtilityModalOpen(false);
          setSelectedBillForPayment(null);
        }}
        bill={selectedBillForPayment}
        tenancyId={dashboardData?.tenancy?.id || ''}
        isLandlord={false}
        onSubmit={handlePayUtilitySubmit}
      />

      {/* MODAL 4: EDIT NAME */}
      {editNameOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-md bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Edit Display Name</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Update your legal name displayed on rent receipts and lease agreements.
            </p>
            <form onSubmit={handleSaveName} className="space-y-4">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditNameOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingName}
                  className="px-4 py-1.5 text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white rounded-xl shadow-xs transition-colors disabled:opacity-50"
                >
                  {isUpdatingName ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
