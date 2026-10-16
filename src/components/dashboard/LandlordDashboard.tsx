import React, { useState } from 'react';
import { 
  Building2, 
  Receipt, 
  Wrench, 
  FileText, 
  CheckCircle2, 
  Clock, 
  LogOut, 
  ArrowLeft,
  Sun,
  Moon,
  Sparkles,
  User,
  Users,
  Send,
  Loader2,
  TrendingUp
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { SAMPLE_TICKETS, SAMPLE_DOCUMENTS } from '../../data/mockData';
import type { MaintenanceTicket, RentalDocument } from '../../types';

interface LandlordDashboardProps {
  onBackToHome: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onViewDocument: (doc: RentalDocument) => void;
}

interface LandlordUnitRent {
  unit: string;
  tenant: string;
  baseRent: number;
  utility: number;
  total: number;
  status: 'Paid' | 'Upcoming';
  method: string;
  receipt: string;
  contact: string;
  dueDate: string;
}

export const LandlordDashboard: React.FC<LandlordDashboardProps> = ({
  onBackToHome,
  theme,
  onToggleTheme,
  onViewDocument,
}) => {
  const { profile, user, signOut, updateProfileName } = useAuth();
  const [activeTab, setActiveTab] = useState<'roll' | 'tickets' | 'tenants' | 'documents' | 'financials' | 'profile'>('roll');
  
  // Landlord units roll
  const [units, setUnits] = useState<LandlordUnitRent[]>([
    { unit: 'Unit 1A', tenant: 'Sharma Family', baseRent: 25000, utility: 2100, total: 27100, status: 'Paid', method: 'UPI Auto-Mandate', receipt: 'RSH-1A-OCT', contact: '+91 98201 11223', dueDate: '1st of month' },
    { unit: 'Unit 2B', tenant: 'Dr. K. Mehta', baseRent: 28000, utility: 1950, total: 29950, status: 'Paid', method: 'NetBanking NEFT', receipt: 'RSH-2B-OCT', contact: '+91 98112 44556', dueDate: '3rd of month' },
    { unit: 'Unit 3A', tenant: 'Rahul S. (3 Flatmates)', baseRent: 22000, utility: 2400, total: 24400, status: 'Paid', method: 'Split UPI Settlement', receipt: 'RSH-3A-OCT', contact: '+91 97118 77889', dueDate: '5th of month' },
    { unit: 'Unit 4B', tenant: 'Elena Rostova', baseRent: 22500, utility: 1850, total: 24350, status: 'Paid', method: 'UPI Ref #9421', receipt: 'RSH-2026-10-9421', contact: '+91 99551 22334', dueDate: '5th of month' },
    { unit: 'Unit 5C', tenant: 'Pooja Verma', baseRent: 21500, utility: 1700, total: 23200, status: 'Upcoming', method: 'Due in 3 Days (Alert Active)', receipt: 'Pending Invoice', contact: '+91 98440 99887', dueDate: '18th of month' },
  ]);

  const [tickets, setTickets] = useState<MaintenanceTicket[]>(SAMPLE_TICKETS);
  const [documents] = useState<RentalDocument[]>(SAMPLE_DOCUMENTS);

  // Edit name modal
  const [editNameOpen, setEditNameOpen] = useState(false);
  const [newName, setNewName] = useState(profile?.full_name || '');
  const [isUpdatingName, setIsUpdatingName] = useState(false);

  const [notification, setNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const handleSettleUnit5C = () => {
    setUnits(prev => prev.map(u => 
      u.unit === 'Unit 5C' 
        ? { ...u, status: 'Paid', receipt: 'RSH-5C-OCT-MANUAL', method: 'Bank Transfer (Reconciled)' } 
        : u
    ));
    showToast('Unit 5C payment manually reconciled. Tax invoice dispatched to tenant.');
  };

  const handleSendReminder5C = () => {
    showToast('Automated WhatsApp & Email rent reminder dispatched to Pooja Verma (Unit 5C).');
  };

  const handleAdvanceTicketStatus = (ticketId: string) => {
    setTickets(prev => prev.map(t => {
      if (t.id === ticketId) {
        const nextStatus = t.status === 'Reported' ? 'In Progress' : 'Resolved';
        return { 
          ...t, 
          status: nextStatus,
          estimatedResolution: nextStatus === 'Resolved' ? 'Verified & Completed' : 'Technician assigned for 4:00 PM'
        };
      }
      return t;
    }));
    showToast(`Ticket #${ticketId} status updated successfully.`);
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

  const displayName = profile?.full_name || user?.user_metadata?.full_name || 'Marcus Vance';
  const displayEmail = profile?.email || user?.email || 'landlord@rentshield.com';

  const totalCollected = units
    .filter(u => u.status === 'Paid')
    .reduce((sum, u) => sum + u.total, 0);

  const totalPending = units
    .filter(u => u.status === 'Upcoming')
    .reduce((sum, u) => sum + u.total, 0);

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
            <button
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
              title="Return to Landing Page"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Landing Page</span>
            </button>

            <div className="h-5 w-px bg-slate-200 dark:bg-navy-700 hidden sm:block" />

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
              onClick={() => signOut()}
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
        
        {/* Welcome Banner Card */}
        <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 text-white rounded-2xl p-6 sm:p-8 shadow-card relative overflow-hidden border border-navy-800">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-teal-500/5 blur-3xl pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold border border-teal-500/30">
                  <Sparkles className="w-3 h-3 text-teal-400" />
                  <span>Verified Property Owner Account &bull; 5 Units Managed</span>
                </div>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/40 uppercase tracking-wider">
                  Sample Property Data
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-2">
                Landlord Overview: {displayName}
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
                Portfolio: <span className="font-semibold text-teal-300">Oakwood Manor (Units 1A-5C), Indiranagar, Bengaluru</span>. Current billing collection rate is at <span className="font-semibold text-emerald-400">84.3%</span>. <span className="text-slate-400 italic text-[11px]">(Sample demonstration records pending Phase 3 property tables)</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={handleSendReminder5C}
                className="px-4 py-2.5 bg-teal-500 hover:bg-teal-400 text-navy-950 font-bold text-xs rounded-xl shadow transition-all flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>Send Due Reminder (Unit 5C)</span>
              </button>
              <button
                onClick={handleSettleUnit5C}
                className="px-4 py-2.5 bg-navy-800 hover:bg-navy-700 text-white font-semibold text-xs rounded-xl border border-navy-700 transition-all flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Reconcile Offline Payment</span>
              </button>
            </div>
          </div>

          {/* Key Portfolio Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-navy-800/80">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-slate-400 font-medium">October Collections</p>
                <span className="text-[9px] text-amber-300/80 font-mono">Sample</span>
              </div>
              <p className="text-lg font-bold text-emerald-400 mt-0.5">₹{totalCollected.toLocaleString('en-IN')}</p>
              <p className="text-[10px] text-slate-400">4 of 5 units settled</p>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-slate-400 font-medium">Pending Invoices</p>
                <span className="text-[9px] text-amber-300/80 font-mono">Sample</span>
              </div>
              <p className="text-lg font-bold text-amber-300 mt-0.5">₹{totalPending.toLocaleString('en-IN')}</p>
              <p className="text-[10px] text-amber-400">Unit 5C due Oct 18</p>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-slate-400 font-medium">Security Deposits Held</p>
                <span className="text-[9px] text-amber-300/80 font-mono">Sample</span>
              </div>
              <p className="text-lg font-bold text-teal-300 mt-0.5">₹3,50,000</p>
              <p className="text-[10px] text-slate-400">Escrow Account Monitored</p>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-slate-400 font-medium">Open Tickets</p>
                <span className="text-[9px] text-amber-300/80 font-mono">Sample</span>
              </div>
              <p className="text-lg font-bold text-white mt-0.5">
                {tickets.filter(t => t.status !== 'Resolved').length} Active
              </p>
              <p className="text-[10px] text-teal-400">All within SLA response</p>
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
            <span>Rent Roll & Invoicing ({units.length} Units)</span>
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
            <span>Tenant Complaints Oversight</span>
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
            <span>Tenant Roster & Leases</span>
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
            <span>Compliance Documents</span>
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
            <span>Yield & Tax Reports</span>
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

        {/* TAB 1: RENT ROLL & INVOICING */}
        {activeTab === 'roll' && (
          <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Active Property Rent Roll</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                    Sample Data
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Oakwood Manor &bull; All 5 units occupied &bull; (Previewing sample UI data ahead of Phase 3 database tables)</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSendReminder5C}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Blast Payment Reminders</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-navy-850 border-b border-slate-200 dark:border-navy-800 text-slate-600 dark:text-slate-300 font-bold">
                    <th className="py-3 px-4">Unit #</th>
                    <th className="py-3 px-4">Tenant Name</th>
                    <th className="py-3 px-4">Base Rent</th>
                    <th className="py-3 px-4">Utility Split</th>
                    <th className="py-3 px-4">Total Due</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Payment Method</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-navy-800 text-slate-700 dark:text-slate-300">
                  {units.map((u) => (
                    <tr key={u.unit} className="hover:bg-slate-50/70 dark:hover:bg-navy-850/60 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                        {u.unit}
                      </td>
                      <td className="py-3.5 px-4 font-medium">
                        {u.tenant}
                        <span className="block text-[10px] text-slate-400">{u.contact}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        ₹{u.baseRent.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4">
                        ₹{u.utility.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                        ₹{u.total.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          u.status === 'Paid'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                        }`}>
                          {u.status === 'Paid' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                        {u.method}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {u.status === 'Upcoming' ? (
                          <button
                            onClick={handleSettleUnit5C}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 border border-teal-300 dark:border-teal-800 font-semibold text-[11px] hover:bg-teal-100"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Reconcile</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-mono">
                            {u.receipt}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: MAINTENANCE OVERSIGHT */}
        {activeTab === 'tickets' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Tenant Maintenance Requests</h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">Sample Records</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any ticket action to advance repair status from Reported &rarr; In Progress &rarr; Resolved
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tickets.map((t) => (
                <div 
                  key={t.id}
                  className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-mono font-bold text-slate-400">{t.id}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        t.status === 'Resolved'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : t.status === 'In Progress'
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                      }`}>
                        {t.status}
                      </span>
                    </div>

                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1.5">{t.title}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 font-medium">{t.unit}</p>
                    
                    <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 mb-3">
                      <span className="px-2 py-0.5 bg-slate-100 dark:bg-navy-850 rounded font-semibold">{t.category}</span>
                      <span className="text-slate-400">&bull;</span>
                      <span className={t.priority === 'High' ? 'text-rose-600 font-bold' : ''}>{t.priority} Priority</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-navy-800 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Reported {t.dateReported}</span>
                      <span className="font-semibold text-teal-600 dark:text-teal-400">{t.estimatedResolution}</span>
                    </div>

                    {t.status !== 'Resolved' && (
                      <button
                        onClick={() => handleAdvanceTicketStatus(t.id)}
                        className="w-full py-1.5 text-xs font-bold rounded-lg bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 text-teal-800 dark:text-teal-200 border border-teal-300 dark:border-teal-800 transition-colors"
                      >
                        {t.status === 'Reported' ? 'Assign Technician (In Progress)' : 'Mark as Fixed & Resolved'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: TENANT ROSTER */}
        {activeTab === 'tenants' && (
          <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Tenant Registry & Emergency Contacts</h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">Sample Roster</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {units.map((u) => (
                <div key={u.unit} className="p-4 rounded-xl bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-800 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">{u.unit}</span>
                    <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-bold text-[10px]">Active Lease</span>
                  </div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{u.tenant}</p>
                  <p className="text-slate-500 dark:text-slate-400">Phone: {u.contact}</p>
                  <p className="text-slate-500 dark:text-slate-400">Cycle: {u.dueDate}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: COMPLIANCE DOCUMENTS */}
        {activeTab === 'documents' && (
          <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-navy-800">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Building & Tenant Agreements</h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">Sample Templates</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Standard registered lease deeds & tax compliance records</p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-navy-800">
              {documents.map((doc) => (
                <div key={doc.id} className="p-4 sm:p-5 flex items-center justify-between hover:bg-slate-50/60 dark:hover:bg-navy-850/50 transition-colors">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center border border-teal-200 dark:border-teal-800 shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">{doc.name}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {doc.category} &bull; {doc.fileSize} &bull; Stamped {doc.uploadDate}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => onViewDocument(doc)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
                  >
                    <span>Inspect</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: YIELD & FINANCIALS */}
        {activeTab === 'financials' && (
          <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Annualized Rental Yield & Tax Summary</h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">Sample Projections</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-800">
                <span className="text-slate-400">Gross Monthly Rent Roll</span>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">₹1,19,000</p>
                <p className="text-[10px] text-teal-600 dark:text-teal-400 mt-1">₹14,28,000 Annualized</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-800">
                <span className="text-slate-400">Utility Pass-Through Flow</span>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">₹9,000</p>
                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1">100% cost recovery from tenants</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-800">
                <span className="text-slate-400">TDS & Section 194-IB Compliance</span>
                <p className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-1">Exempt</p>
                <p className="text-[10px] text-slate-400 mt-1">Individual units under ₹50,000/mo threshold</p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: PROFILE */}
        {activeTab === 'profile' && (
          <div className="bg-white dark:bg-navy-900 rounded-2xl shadow-card border border-slate-200 dark:border-navy-800 p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">Landlord Profile & Authentication</h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-800">Database Profile</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Linked to Supabase auth.users & public.profiles</p>
              </div>
              <button
                onClick={() => {
                  setNewName(displayName);
                  setEditNameOpen(true);
                }}
                className="px-3.5 py-1.5 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors"
              >
                Edit Display Name
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-800">
                <span className="text-slate-400 text-[11px]">Full Legal Name</span>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">{displayName}</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-800">
                <span className="text-slate-400 text-[11px]">Email Address</span>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">{displayEmail}</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-800">
                <span className="text-slate-400 text-[11px]">Account Role</span>
                <p className="font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wide mt-0.5">Landlord / Owner</p>
                <p className="text-[10px] text-slate-400 mt-1">Verified with Property Deed Records</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-850 border border-slate-200 dark:border-navy-800">
                <span className="text-slate-400 text-[11px]">User Account ID</span>
                <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 truncate">{user?.id || profile?.id || 'demo-landlord-session'}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-navy-800 flex items-center justify-between">
              <span className="text-xs text-slate-500">Need to switch accounts or log out?</span>
              <button
                onClick={() => signOut()}
                className="px-4 py-2 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-bold rounded-xl border border-rose-200 dark:border-rose-900/60 transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Edit Name Modal */}
      {editNameOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-sm bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Edit Full Name</h3>
            <form onSubmit={handleSaveName} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-navy-850 border border-slate-200 dark:border-navy-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditNameOpen(false)}
                  className="px-3.5 py-2 bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingName}
                  className="px-4 py-2 bg-navy-900 dark:bg-teal-600 text-white rounded-xl font-bold flex items-center gap-1.5"
                >
                  {isUpdatingName && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
