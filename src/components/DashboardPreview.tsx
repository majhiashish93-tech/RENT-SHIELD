import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Receipt, 
  Zap, 
  Wrench, 
  FileText, 
  CheckCircle2, 
  Clock, 
  Download, 
  Plus, 
  Eye, 
  Building,
  Send,
  UserCheck,
  Building2,
  PhoneCall,
  Check
} from 'lucide-react';
import { 
  SAMPLE_RENT_RECORDS, 
  SAMPLE_TICKETS, 
  SAMPLE_DOCUMENTS 
} from '../data/mockData';
import type { RentRecord, MaintenanceTicket, RentalDocument } from '../types';

interface DashboardPreviewProps {
  onViewDocument?: (doc: RentalDocument) => void;
  onOpenReceipt?: (record: RentRecord) => void;
}

interface LandlordUnitRent {
  unit: string;
  tenant: string;
  baseRent: number;
  utility: number;
  total: number;
  amountPaid: number;
  pendingDue: number;
  status: 'Paid' | 'Upcoming';
  method: string;
  receipt: string;
  contact: string;
}

export const DashboardPreview: React.FC<DashboardPreviewProps> = ({
  onViewDocument,
  onOpenReceipt
}) => {
  const [activeTab, setActiveTab] = useState<'ledger' | 'utility' | 'tickets' | 'documents' | 'deposit'>('ledger');
  const [viewRole, setViewRole] = useState<'tenant' | 'landlord'>('tenant');
  
  // Tenant states
  const [rentRecords, setRentRecords] = useState<RentRecord[]>(SAMPLE_RENT_RECORDS);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>(SAMPLE_TICKETS);
  
  // Landlord states
  const [landlordRoll, setLandlordRoll] = useState<LandlordUnitRent[]>([
    { unit: 'Unit 1A', tenant: 'Sharma Family', baseRent: 25000, utility: 2100, total: 27100, amountPaid: 27100, pendingDue: 0, status: 'Paid', method: 'UPI Auto-Mandate', receipt: 'RSH-1A-OCT', contact: '+91 98201 11223' },
    { unit: 'Unit 2B', tenant: 'Dr. K. Mehta', baseRent: 28000, utility: 1950, total: 29950, amountPaid: 29950, pendingDue: 0, status: 'Paid', method: 'NetBanking NEFT', receipt: 'RSH-2B-OCT', contact: '+91 98112 44556' },
    { unit: 'Unit 3A', tenant: 'Rahul S. (3 Flatmates)', baseRent: 22000, utility: 2400, total: 24400, amountPaid: 24400, pendingDue: 0, status: 'Paid', method: 'Split UPI Settlement', receipt: 'RSH-3A-OCT', contact: '+91 97118 77889' },
    { unit: 'Unit 4B', tenant: 'Elena Rostova', baseRent: 22500, utility: 1850, total: 24350, amountPaid: 24350, pendingDue: 0, status: 'Paid', method: 'UPI Ref #9421', receipt: 'RSH-2026-10-9421', contact: '+91 99551 22334' },
    { unit: 'Unit 5C', tenant: 'Pooja Verma', baseRent: 21500, utility: 1700, total: 23200, amountPaid: 0, pendingDue: 23200, status: 'Upcoming', method: 'Due in 3 Days (Alert Active)', receipt: 'Pending Invoice', contact: '+91 98440 99887' },
  ]);

  const [previewNotice, setPreviewNotice] = useState<string | null>(null);

  const showPreviewToast = (msg: string) => {
    setPreviewNotice(msg);
    setTimeout(() => setPreviewNotice(null), 3500);
  };

  const handleSimulatePayment = () => {
    setRentRecords(prev => prev.map(rec => 
      rec.status === 'Upcoming' 
        ? { ...rec, status: 'Paid', receiptId: 'RSH-2026-12-REC' } 
        : rec
    ));
    showPreviewToast('Payment confirmed: Instant verified receipt generated!');
  };

  const handleSimulateNewTicket = () => {
    const newTicket: MaintenanceTicket = {
      id: `TICK-80${Math.floor(Math.random() * 90 + 50)}`,
      unit: 'Apt 4B - Oakwood Manor',
      title: 'Water filter pressure valve check',
      category: 'Plumbing',
      status: 'Reported',
      priority: 'Medium',
      dateReported: 'Just now',
      estimatedResolution: 'Under Landlord Review',
      photosCount: 1
    };
    setTickets([newTicket, ...tickets]);
    showPreviewToast('New tenant complaint ticket logged with photo evidence.');
  };

  const handleLandlordSettle5C = () => {
    setLandlordRoll(prev => prev.map(u => 
      u.unit === 'Unit 5C' 
        ? { ...u, status: 'Paid', amountPaid: u.total, pendingDue: 0, receipt: 'RSH-5C-OCT-MANUAL', method: 'Bank Transfer (Reconciled)' } 
        : u
    ));
    showPreviewToast('Unit 5C (Pooja Verma) marked as reconciled! Dual receipt issued.');
  };

  return (
    <section id="dashboard-preview" className="py-20 sm:py-28 bg-slate-100/70 dark:bg-navy-950 border-b border-slate-200 dark:border-navy-900 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider mb-3">
            <span>Dual Role Architecture</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-950 dark:text-white tracking-tight">
            Interactive Dashboard Showcase
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600 dark:text-slate-300 font-normal">
            Switch between the <strong className="text-teal-700 dark:text-teal-400">Tenant Portal</strong> and the <strong className="text-navy-900 dark:text-white">Landlord Command Center</strong> below to preview the live experience.
          </p>
        </div>

        {/* Floating Preview Toast */}
        {previewNotice && (
          <div className="fixed bottom-6 right-6 z-50 bg-navy-900 text-white px-4 py-3 rounded-xl shadow-elevated border border-teal-500/40 flex items-center gap-2 text-xs font-semibold animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
            <span>{previewNotice}</span>
          </div>
        )}

        {/* Main Dashboard Window */}
        <div className="max-w-5xl mx-auto bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-elevated overflow-hidden">
          
          {/* Dashboard Header Bar */}
          <div className="bg-navy-900 text-white px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-navy-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-400">
                {viewRole === 'tenant' ? <UserCheck className="w-5 h-5" /> : <Building className="w-5 h-5" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm sm:text-base text-white">
                    {viewRole === 'tenant' ? 'Oakwood Manor • Unit 4B' : 'Oakwood Manor Portfolio (8 Units)'}
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                    {viewRole === 'tenant' ? 'Active Tenancy' : '100% Occupancy'}
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  {viewRole === 'tenant' 
                    ? 'Tenant Profile: Elena Rostova • Lease Exp: Jan 31, 2027 • Security Deposit: ₹45,000 Safe' 
                    : 'Owner Portal: Marcus Vance Property Mgmt • Monthly Invoiced: ₹1,80,000 • 8 Leases Active'}
                </p>
              </div>
            </div>

            {/* Switch Perspective Control */}
            <div className="flex items-center gap-1.5 bg-navy-950 p-1.5 rounded-xl border border-navy-800 self-stretch sm:self-auto justify-center">
              <span className="text-[11px] text-slate-400 pl-2 hidden md:inline">Current View:</span>
              <button
                onClick={() => {
                  setViewRole('tenant');
                  showPreviewToast('Switched to Tenant Portal (Elena Rostova)');
                }}
                className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                  viewRole === 'tenant' 
                    ? 'bg-teal-600 text-white shadow-xs' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Tenant View</span>
              </button>
              <button
                onClick={() => {
                  setViewRole('landlord');
                  showPreviewToast('Switched to Landlord Management Center (Marcus Vance)');
                }}
                className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                  viewRole === 'landlord' 
                    ? 'bg-teal-600 text-white shadow-xs' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Landlord View</span>
              </button>
            </div>
          </div>

          {/* Role Status Sub-strip */}
          <div className="bg-slate-50 dark:bg-navy-850 px-4 sm:px-6 py-2.5 border-b border-slate-200 dark:border-navy-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            {viewRole === 'tenant' ? (
              <>
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-navy-900 dark:text-white">Tenant Account:</span>
                  <span>Elena Rostova (Unit 4B)</span>
                  <span className="text-slate-300 dark:text-navy-700">|</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Rent Account In Good Standing</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Landlord: Marcus Vance (+91 98110 54321)
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className="w-2 h-2 rounded-full bg-teal-500" />
                  <span className="font-semibold text-navy-900 dark:text-white">Building Overview:</span>
                  <span>8 Total Units (8 Occupied, 0 Vacant)</span>
                  <span className="text-slate-300 dark:text-navy-700">|</span>
                  <span className="text-teal-700 dark:text-teal-400 font-semibold">Total Escrow Held: ₹3,60,000</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                    Oct Collection: 91% Reconciled
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Tab Navigation */}
          <div className="flex border-b border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 overflow-x-auto scrollbar-none px-2 sm:px-3">
            <button
              onClick={() => setActiveTab('ledger')}
              className={`flex items-center gap-1.5 px-3 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-all ${
                activeTab === 'ledger'
                  ? 'border-teal-600 text-navy-900 dark:text-teal-300 bg-slate-50/50 dark:bg-navy-850/60'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
              }`}
            >
              <Receipt className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>{viewRole === 'tenant' ? 'My Rent & Slips' : 'Rent Roll (8 Units)'}</span>
            </button>

            <button
              onClick={() => setActiveTab('utility')}
              className={`flex items-center gap-1.5 px-3 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-all ${
                activeTab === 'utility'
                  ? 'border-teal-600 text-navy-900 dark:text-teal-300 bg-slate-50/50 dark:bg-navy-850/60'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
              }`}
            >
              <Zap className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>{viewRole === 'tenant' ? 'My Utility Split' : 'Utility Billing'}</span>
            </button>

            <button
              onClick={() => setActiveTab('tickets')}
              className={`flex items-center gap-1.5 px-3 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-all ${
                activeTab === 'tickets'
                  ? 'border-teal-600 text-navy-900 dark:text-teal-300 bg-slate-50/50 dark:bg-navy-850/60'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
              }`}
            >
              <Wrench className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>{viewRole === 'tenant' ? `My Complaints (${tickets.length})` : 'Vendor Dispatch'}</span>
            </button>

            <button
              onClick={() => setActiveTab('documents')}
              className={`flex items-center gap-1.5 px-3 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-all ${
                activeTab === 'documents'
                  ? 'border-teal-600 text-navy-900 dark:text-teal-300 bg-slate-50/50 dark:bg-navy-850/60'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>{viewRole === 'tenant' ? 'My Lease & KYC Vault' : 'Contracts Archive'}</span>
            </button>

            <button
              onClick={() => setActiveTab('deposit')}
              className={`flex items-center gap-1.5 px-3 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-all ${
                activeTab === 'deposit'
                  ? 'border-teal-600 text-navy-900 dark:text-teal-300 bg-slate-50/50 dark:bg-navy-850/60'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>{viewRole === 'tenant' ? 'My Deposit Shield' : 'Escrow Ledger'}</span>
            </button>
          </div>

          {/* Tab Content Area */}
          <div className="p-4 sm:p-6 min-h-[380px] bg-white dark:bg-navy-900 text-slate-800 dark:text-slate-100">
            
            {/* ========================================================
                TAB 1: RENT LEDGER
               ======================================================== */}
            {activeTab === 'ledger' && (
              viewRole === 'tenant' ? (
                /* TENANT VIEW: My Personal Rent Statements */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                    <div>
                      <h4 className="text-sm font-bold text-navy-900 dark:text-white">
                        My Personal Rent History &bull; Unit 4B
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Dual-signed receipts with verifiable transaction hashes.
                      </p>
                    </div>
                    <button
                      onClick={handleSimulatePayment}
                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 shadow-xs"
                    >
                      <span>Pay Dec Rent (₹22,500 via UPI)</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-navy-850 border-y border-slate-200 dark:border-navy-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                          <th className="py-2.5 px-3">Billing Cycle</th>
                          <th className="py-2.5 px-3">Apartment Unit</th>
                          <th className="py-2.5 px-3">Total Invoiced</th>
                          <th className="py-2.5 px-3">Amount Paid</th>
                          <th className="py-2.5 px-3">Pending Due</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3">Audit Slip Ref</th>
                          <th className="py-2.5 px-3 text-right">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                        {rentRecords.map((item, idx) => {
                          const isPaid = item.status === 'Paid';
                          const paidAmount = isPaid ? item.total : 0;
                          const pendingDue = isPaid ? 0 : item.total;

                          return (
                            <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-navy-850/60 transition-colors">
                              <td className="py-3 px-3 font-semibold text-navy-900 dark:text-white">
                                {item.month}
                                <span className="block text-[11px] text-slate-400 font-normal">
                                  Due: {item.dueDate}
                                </span>
                              </td>
                              <td className="py-3 px-3">
                                <span className="px-2 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 font-extrabold text-[11px] border border-teal-200 dark:border-teal-800">
                                  Unit 4B
                                </span>
                              </td>
                              <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300">₹{item.total.toLocaleString('en-IN')}</td>
                              <td className="py-3 px-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">₹{paidAmount.toLocaleString('en-IN')}</td>
                              <td className="py-3 px-3 font-mono font-bold">
                                {pendingDue > 0 ? (
                                  <span className="text-amber-600 dark:text-amber-400">₹{pendingDue.toLocaleString('en-IN')}</span>
                                ) : (
                                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">₹0 (Paid)</span>
                                )}
                              </td>
                            <td className="py-3 px-3">
                              {item.status === 'Paid' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                  Paid
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                  <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                  Upcoming
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {item.receiptId}
                            </td>
                            <td className="py-3 px-3 text-right">
                              {item.status === 'Paid' ? (
                                <button
                                  onClick={() => {
                                    if (onOpenReceipt) onOpenReceipt(item);
                                    else showPreviewToast(`Receipt ${item.receiptId} downloaded`);
                                  }}
                                  className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-semibold hover:text-teal-800 dark:hover:text-teal-300 hover:underline"
                                >
                                  <Download className="w-3 h-3" />
                                  Download PDF
                                </button>
                              ) : (
                                <span className="text-slate-400 text-[11px]">Due in 22 days</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                /* LANDLORD VIEW: Building-wide Rent Roll */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                    <div>
                      <h4 className="text-sm font-bold text-navy-900 dark:text-white">
                        October 2026 Building Rent Roll &bull; Oakwood Manor
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Monthly reconciliation across all apartment units. 4 of 5 active units collected.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => showPreviewToast('WhatsApp reminder sent to Unit 5C (Pooja Verma)')}
                        className="px-3 py-1.5 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span>Remind Pending Units</span>
                      </button>
                      <button
                        onClick={handleLandlordSettle5C}
                        className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Record Offline Cash / Transfer</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-navy-850 border-y border-slate-200 dark:border-navy-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                          <th className="py-2.5 px-3">Apartment Unit</th>
                          <th className="py-2.5 px-3">Tenant Name</th>
                          <th className="py-2.5 px-3">Monthly Rent</th>
                          <th className="py-2.5 px-3">Amount Paid</th>
                          <th className="py-2.5 px-3">Pending Due</th>
                          <th className="py-2.5 px-3">Collection Status</th>
                          <th className="py-2.5 px-3">Payment Channel</th>
                          <th className="py-2.5 px-3 text-right">Receipt Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                        {landlordRoll.map((unit, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-navy-850/60 transition-colors">
                            <td className="py-3 px-3 font-bold text-navy-900 dark:text-white">
                              {unit.unit}
                            </td>
                            <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200">
                              {unit.tenant}
                              <span className="block text-[10px] text-slate-400 font-normal">{unit.contact}</span>
                            </td>
                            <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300">₹{unit.baseRent.toLocaleString('en-IN')}</td>
                            <td className="py-3 px-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">₹{unit.amountPaid.toLocaleString('en-IN')}</td>
                            <td className="py-3 px-3 font-mono font-bold">
                              {unit.pendingDue > 0 ? (
                                <span className="text-amber-600 dark:text-amber-400">₹{unit.pendingDue.toLocaleString('en-IN')}</span>
                              ) : (
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">₹0</span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              {unit.status === 'Paid' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                  Received
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                  <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                  Pending
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-[11px] text-slate-600 dark:text-slate-400">
                              {unit.method}
                            </td>
                            <td className="py-3 px-3 text-right">
                              {unit.status === 'Paid' ? (
                                <span className="text-teal-700 dark:text-teal-400 font-semibold font-mono text-[11px]">
                                  {unit.receipt}
                                </span>
                              ) : (
                                <button
                                  onClick={handleLandlordSettle5C}
                                  className="text-xs text-amber-700 dark:text-amber-400 font-bold hover:underline"
                                >
                                  Mark Received
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            )}

            {/* ========================================================
                TAB 2: UTILITY SPLITS
               ======================================================== */}
            {activeTab === 'utility' && (
              viewRole === 'tenant' ? (
                /* TENANT VIEW: My Share Breakdown */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                    <div>
                      <h4 className="text-sm font-bold text-navy-900 dark:text-white">
                        My Unit 4B Utility Calculation
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Itemized calculations with verified master invoices attached by landlord.
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-navy-800 px-3 py-1 rounded-lg">
                      Cycle: Oct 01 - Oct 31, 2026
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850 shadow-xs">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-xs text-navy-900 dark:text-white flex items-center gap-1.5">
                          <Zap className="w-4 h-4 text-amber-500" />
                          My Electricity Share
                        </span>
                        <span className="text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                          Settled
                        </span>
                      </div>
                      <div className="text-xl font-bold font-mono text-navy-900 dark:text-white mb-1">₹1,550.00</div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                        Sub-meter 50% split of Unit 4B ₹3,100 bill
                      </p>
                      <button 
                        onClick={() => showPreviewToast('Viewing landlord uploaded BSES Power Bill...')}
                        className="w-full text-center py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg transition-colors"
                      >
                        Inspect Landlord Bill PDF
                      </button>
                    </div>

                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850 shadow-xs">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-xs text-navy-900 dark:text-white flex items-center gap-1.5">
                          <Zap className="w-4 h-4 text-blue-500" />
                          Water &amp; Waste Share
                        </span>
                        <span className="text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                          Settled
                        </span>
                      </div>
                      <div className="text-xl font-bold font-mono text-navy-900 dark:text-white mb-1">₹300.00</div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                        Fixed municipal water share for Unit 4B
                      </p>
                      <button 
                        onClick={() => showPreviewToast('Viewing Jal Board statement...')}
                        className="w-full text-center py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg transition-colors"
                      >
                        View Meter Image
                      </button>
                    </div>

                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850 shadow-xs">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-xs text-navy-900 dark:text-white flex items-center gap-1.5">
                          <Zap className="w-4 h-4 text-purple-500" />
                          High-Speed Broadband
                        </span>
                        <span className="text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                          Shared
                        </span>
                      </div>
                      <div className="text-xl font-bold font-mono text-navy-900 dark:text-white mb-1">₹500.00</div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                        300 Mbps unlimited fiber connection
                      </p>
                      <button 
                        onClick={() => showPreviewToast('Fiber ISP e-statement verified')}
                        className="w-full text-center py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg transition-colors"
                      >
                        View ISP Statement
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* LANDLORD VIEW: Master Utility Invoices & Sub-Meter Splitting */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                    <div>
                      <h4 className="text-sm font-bold text-navy-900 dark:text-white">
                        Building Master Utility Invoices &amp; Sub-Meter Splitting
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Upload municipal power/water invoices to auto-calculate per-unit tenant obligations.
                      </p>
                    </div>
                    <button
                      onClick={() => showPreviewToast('Upload prompt opened: Select new utility PDF invoice')}
                      className="px-3 py-1.5 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5 text-teal-400 dark:text-white" />
                      <span>+ Upload Master Utility Bill</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-navy-900 dark:text-white">Master Electricity Bill</span>
                        <span className="text-[10px] font-bold bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 px-1.5 py-0.5 rounded">Oct 2026</span>
                      </div>
                      <div className="text-xl font-bold font-mono text-navy-900 dark:text-white mb-2">₹14,200.00 Total</div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                        Split across 8 unit sub-meters. 7 of 8 tenants have settled their allocated share.
                      </p>
                      <button 
                        onClick={() => showPreviewToast('Recalculating sub-meter allocation ratios...')}
                        className="w-full text-center py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg transition-colors"
                      >
                        Sub-Meter Reading Log
                      </button>
                    </div>

                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-navy-900 dark:text-white">Municipal Water &amp; Sewage</span>
                        <span className="text-[10px] font-bold bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 px-1.5 py-0.5 rounded">Oct 2026</span>
                      </div>
                      <div className="text-xl font-bold font-mono text-navy-900 dark:text-white mb-2">₹2,400.00 Total</div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                        Fixed ₹300 per unit across 8 occupied units. 8 of 8 settled.
                      </p>
                      <button 
                        onClick={() => showPreviewToast('Viewing Municipal Jal Board statement...')}
                        className="w-full text-center py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg transition-colors"
                      >
                        Municipal Receipt
                      </button>
                    </div>

                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-navy-900 dark:text-white">Building Common Diesel Genset</span>
                        <span className="text-[10px] font-bold bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 px-1.5 py-0.5 rounded">Backup</span>
                      </div>
                      <div className="text-xl font-bold font-mono text-navy-900 dark:text-white mb-2">₹4,200.00 Total</div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                        Genset run-time: 14 hours during grid maintenance. Shared equally.
                      </p>
                      <button 
                        onClick={() => showPreviewToast('Viewing Genset diesel fuel invoices...')}
                        className="w-full text-center py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg transition-colors"
                      >
                        Fuel Log &amp; Receipts
                      </button>
                    </div>
                  </div>
                </div>
              )
            )}

            {/* ========================================================
                TAB 3: MAINTENANCE TICKETS
               ======================================================== */}
            {activeTab === 'tickets' && (
              viewRole === 'tenant' ? (
                /* TENANT VIEW: My Complaint Tickets */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                    <div>
                      <h4 className="text-sm font-bold text-navy-900 dark:text-white">
                        My Unit 4B Complaint &amp; Repair Desk
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Submit maintenance requests with photos. Landlord updates progress in real time.
                      </p>
                    </div>
                    <button
                      onClick={handleSimulateNewTicket}
                      className="px-3 py-1.5 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 self-start sm:self-auto"
                    >
                      <Plus className="w-3.5 h-3.5 text-teal-400 dark:text-white" />
                      <span>Report Sample Issue (Photos)</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {tickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="border border-slate-200/90 dark:border-navy-800 rounded-xl p-3.5 sm:p-4 hover:border-slate-300 dark:hover:border-navy-700 transition-colors bg-white dark:bg-navy-850 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                            ticket.status === 'Resolved' 
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800' 
                              : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                          }`}>
                            <Wrench className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="text-xs font-bold text-navy-950 dark:text-white font-mono">
                                {ticket.id}
                              </span>
                              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                                {ticket.title}
                              </span>
                              <span className="text-[10px] font-semibold bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.2 rounded">
                                {ticket.category}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Reported: {ticket.dateReported} &bull; Est. Resolution: {ticket.estimatedResolution} &bull; {ticket.photosCount} photos attached
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            ticket.status === 'Resolved'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                          }`}>
                            {ticket.status}
                          </span>
                          <button
                            onClick={() => showPreviewToast(`Ticket ${ticket.id} timeline opened.`)}
                            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 px-2 py-1 rounded hover:bg-slate-50 dark:hover:bg-navy-800"
                          >
                            View Thread &rarr;
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* LANDLORD VIEW: Property Vendor Dispatch & Repair Approval */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                    <div>
                      <h4 className="text-sm font-bold text-navy-900 dark:text-white">
                        Property Maintenance Dispatch &amp; Work Orders
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Manage vendor quotes, dispatch verified plumbers/electricians, and approve repair costs.
                      </p>
                    </div>
                    <button
                      onClick={() => showPreviewToast('Vendor directory opened: 6 verified electricians, plumbers, HVAC techs')}
                      className="px-3 py-1.5 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>Vendor Directory</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {/* Active Ticket 1 */}
                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-navy-950 dark:text-white font-mono">TICK-8042</span>
                          <span className="text-xs font-bold bg-navy-100 dark:bg-navy-800 text-navy-900 dark:text-teal-300 px-2 py-0.5 rounded">Unit 4B (Elena)</span>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">Under-sink kitchen drain slow drainage</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Assigned: <strong className="text-slate-700 dark:text-slate-200">Ramesh Plumbing Services</strong> (+91 98110 23456) &bull; Quote: <strong className="text-slate-700 dark:text-slate-200">₹850 approved</strong> &bull; Scheduled: Oct 15, 10:00 AM
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => showPreviewToast('Vendor call connected to Ramesh Plumber')}
                          className="px-3 py-1.5 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg"
                        >
                          Call Vendor
                        </button>
                        <button 
                          onClick={() => showPreviewToast('Ticket TICK-8042 marked resolved with repair invoice!')}
                          className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg"
                        >
                          Mark Job Completed
                        </button>
                      </div>
                    </div>

                    {/* Active Ticket 2 */}
                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-navy-950 dark:text-white font-mono">TICK-8039</span>
                          <span className="text-xs font-bold bg-navy-100 dark:bg-navy-800 text-navy-900 dark:text-teal-300 px-2 py-0.5 rounded">Unit 2A (Dr. Mehta)</span>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">Air conditioner filter annual servicing</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Handled by: Building Caretaker &bull; Cost: ₹400 &bull; Completed Sep 30
                        </p>
                      </div>
                      <span className="text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-full">
                        Resolved &amp; Closed
                      </span>
                    </div>
                  </div>
                </div>
              )
            )}

            {/* ========================================================
                TAB 4: DOCUMENT VAULT
               ======================================================== */}
            {activeTab === 'documents' && (
              viewRole === 'tenant' ? (
                /* TENANT VIEW: My Personal Lease & Verification Docs */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                    <div>
                      <h4 className="text-sm font-bold text-navy-900 dark:text-white">
                        My Personal Tenancy &bull; Unit 4B Vault
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Registered tenancy agreement, police verification form, and inspection report.
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 px-2.5 py-1 rounded-lg flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      All KYC Verified
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {SAMPLE_DOCUMENTS.map((doc) => (
                      <div
                        key={doc.id}
                        className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850 flex flex-col justify-between hover:shadow-subtle transition-all"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center">
                              <FileText className="w-4 h-4" />
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded border border-teal-200/60 dark:border-teal-800">
                              {doc.category}
                            </span>
                          </div>
                          <h5 className="text-xs font-bold text-navy-900 dark:text-white mb-1 break-all">
                            {doc.name}
                          </h5>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                            Size: {doc.fileSize} &bull; Uploaded: {doc.uploadDate}
                          </p>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-navy-800/60 p-2 rounded mb-4">
                            <span className="font-medium text-slate-500 dark:text-slate-400 block mb-0.5">Signatories:</span>
                            {doc.parties.join(', ')}
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            if (onViewDocument) onViewDocument(doc);
                            else showPreviewToast(`Opened preview for ${doc.name}`);
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-navy-900 dark:text-slate-100 bg-slate-100 dark:bg-navy-800 hover:bg-slate-200 dark:hover:bg-navy-700 rounded-lg transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>Inspect Document</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* LANDLORD VIEW: Master Property Document Archive */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                    <div>
                      <h4 className="text-sm font-bold text-navy-900 dark:text-white">
                        Property Compliance &amp; Master Leases Archive
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Central repository for registered tenant contracts, municipal occupancy, and fire safety NOCs.
                      </p>
                    </div>
                    <button
                      onClick={() => showPreviewToast('Drafting tool opened: Create registered lease agreement')}
                      className="px-3 py-1.5 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5 text-teal-400 dark:text-white" />
                      <span>+ Add New Tenancy Contract</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-bold uppercase bg-navy-100 dark:bg-navy-800 text-navy-900 dark:text-teal-300 px-2 py-0.5 rounded">All Units</span>
                        <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> 8 Verified</span>
                      </div>
                      <h5 className="text-xs font-bold text-navy-900 dark:text-white mb-1">8 Registered Tenancy Agreements</h5>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">All contracts notarized with digital stamping.</p>
                      <button onClick={() => showPreviewToast('Viewing list of 8 unit contracts...')} className="w-full py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg">
                        View All Contracts
                      </button>
                    </div>

                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-bold uppercase bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 px-2 py-0.5 rounded">Compliance</span>
                        <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Valid to 2028</span>
                      </div>
                      <h5 className="text-xs font-bold text-navy-900 dark:text-white mb-1">Building Fire &amp; Municipal NOC</h5>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">Annual inspection clearance certificate.</p>
                      <button onClick={() => showPreviewToast('Inspecting Fire Safety NOC...')} className="w-full py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg">
                        Inspect NOC PDF
                      </button>
                    </div>

                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-bold uppercase bg-slate-100 dark:bg-navy-800 text-slate-800 dark:text-slate-200 px-2 py-0.5 rounded">Police KYC</span>
                        <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> 100% Cleared</span>
                      </div>
                      <h5 className="text-xs font-bold text-navy-900 dark:text-white mb-1">Tenant Police Verification Registry</h5>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">Local police station acknowledgment receipts.</p>
                      <button onClick={() => showPreviewToast('Inspecting police verification registry...')} className="w-full py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-lg">
                        Inspect Verification Dossier
                      </button>
                    </div>
                  </div>
                </div>
              )
            )}

            {/* ========================================================
                TAB 5: DEPOSIT SHIELD
               ======================================================== */}
            {activeTab === 'deposit' && (
              viewRole === 'tenant' ? (
                /* TENANT VIEW: My Security Deposit Baseline */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                    <div>
                      <h4 className="text-sm font-bold text-navy-900 dark:text-white">
                        My Unit 4B Security Deposit Shield
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Pre-move-in condition photographs prevent unfair deductions upon departure.
                      </p>
                    </div>
                    <span className="text-xs font-bold text-navy-900 dark:text-white bg-slate-100 dark:bg-navy-800 px-3 py-1 rounded-lg">
                      My Deposit Held: ₹45,000.00
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-slate-50/50 dark:bg-navy-850/60">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-3">
                        My Deposit Escrow Record
                      </span>
                      <div className="space-y-2.5 text-xs">
                        <div className="flex justify-between py-1.5 border-b border-slate-200 dark:border-navy-800">
                          <span className="text-slate-600 dark:text-slate-300">Initial Escrow Deposited:</span>
                          <span className="font-bold text-navy-900 dark:text-white font-mono">₹45,000.00</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-slate-200 dark:border-navy-800">
                          <span className="text-slate-600 dark:text-slate-300">Disputed Deductions Claimed:</span>
                          <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono">₹0.00 (Zero Claims)</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-slate-200 dark:border-navy-800">
                          <span className="text-slate-600 dark:text-slate-300">Move-in Joint Inspection:</span>
                          <span className="font-semibold text-slate-900 dark:text-white">Feb 01, 2026 (Both Signed)</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-slate-600 dark:text-slate-300">Guaranteed Release Value:</span>
                          <span className="font-black text-teal-700 dark:text-teal-400 font-mono text-sm">₹45,000.00</span>
                        </div>
                      </div>
                    </div>

                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-3">
                        Move-In Condition Photos (24 Photos)
                      </span>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between p-2 rounded bg-slate-50 dark:bg-navy-800/80">
                          <span className="font-medium text-slate-800 dark:text-slate-200">Living Room Baseboards &amp; Walls</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold text-[11px] flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> 6 Photos Verified
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-2 rounded bg-slate-50 dark:bg-navy-800/80">
                          <span className="font-medium text-slate-800 dark:text-slate-200">Kitchen Countertops &amp; Hob</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold text-[11px] flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> 8 Photos Verified
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-2 rounded bg-slate-50 dark:bg-navy-800/80">
                          <span className="font-medium text-slate-800 dark:text-slate-200">Bathroom Tiles &amp; Geyser</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold text-[11px] flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> 10 Photos Verified
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* LANDLORD VIEW: Building Escrow Reserve & Unit Checklists */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
                    <div>
                      <h4 className="text-sm font-bold text-navy-900 dark:text-white">
                        Building Security Deposit Reserve &bull; ₹3,60,000 Total
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Audit trail across all 8 units. Every unit holds signed move-in condition baseline photos.
                      </p>
                    </div>
                    <button
                      onClick={() => showPreviewToast('Move-out walkthrough scheduler opened')}
                      className="px-3 py-1.5 bg-navy-900 dark:bg-teal-600 hover:bg-navy-850 dark:hover:bg-teal-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5 text-teal-400 dark:text-white" />
                      <span>Schedule Move-Out Inspection</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-white dark:bg-navy-850">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-3">
                        Unit-by-Unit Deposit Ledger
                      </span>
                      <div className="space-y-2 text-xs divide-y divide-slate-100 dark:divide-navy-800">
                        <div className="flex justify-between py-1.5">
                          <span className="text-slate-600 dark:text-slate-300">Unit 1A (Sharma Family):</span>
                          <span className="font-mono font-bold text-navy-900 dark:text-white">₹50,000.00 &bull; Safe</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-slate-600 dark:text-slate-300">Unit 2B (Dr. Mehta):</span>
                          <span className="font-mono font-bold text-navy-900 dark:text-white">₹55,000.00 &bull; Safe</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-slate-600 dark:text-slate-300">Unit 3A (Rahul S.):</span>
                          <span className="font-mono font-bold text-navy-900 dark:text-white">₹45,000.00 &bull; Safe</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-slate-600 dark:text-slate-300">Unit 4B (Elena Rostova):</span>
                          <span className="font-mono font-bold text-navy-900 dark:text-white">₹45,000.00 &bull; Safe</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-slate-600 dark:text-slate-300">Unit 5C (Pooja Verma):</span>
                          <span className="font-mono font-bold text-navy-900 dark:text-white">₹40,000.00 &bull; Safe</span>
                        </div>
                      </div>
                    </div>

                    <div className="border border-slate-200 dark:border-navy-800 rounded-xl p-4 bg-slate-50/50 dark:bg-navy-850/60">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-3">
                        Dispute Mitigation Summary
                      </span>
                      <div className="space-y-2.5 text-xs">
                        <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300">
                          <span className="font-bold block mb-0.5">100% Photographic Baseline:</span>
                          All 8 units possess timestamped photographic condition reports signed at move-in.
                        </div>
                        <div className="p-2.5 rounded-lg bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700 text-slate-700 dark:text-slate-300">
                          <span className="font-bold block mb-0.5">Zero Arbitrary Deductions:</span>
                          Any repair deductibles must have contractor invoices and mutual sign-offs attached.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            )}

          </div>

          {/* Bottom Bar: Quick actions */}
          <div className="bg-slate-50 dark:bg-navy-850 px-4 sm:px-6 py-3 border-t border-slate-200 dark:border-navy-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-teal-500" />
              <span>
                {viewRole === 'tenant' 
                  ? 'Active Tenant Portal: Elena Rostova (Unit 4B)' 
                  : 'Active Landlord Hub: Marcus Vance (8 Units Portfolio)'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => showPreviewToast(`Exported full ${viewRole === 'tenant' ? 'tenancy records' : 'building rent roll'} as CSV`)}
                className="hover:text-navy-900 dark:hover:text-white font-semibold transition-colors"
              >
                Export CSV Statement
              </button>
              <span className="text-slate-300 dark:text-navy-700">|</span>
              <button
                onClick={() => {
                  const newRole = viewRole === 'tenant' ? 'landlord' : 'tenant';
                  setViewRole(newRole);
                  showPreviewToast(`Switched view to ${newRole === 'tenant' ? 'Tenant Portal' : 'Landlord Management Hub'}`);
                }}
                className="text-teal-700 dark:text-teal-400 font-bold hover:text-teal-800 dark:hover:text-teal-300 transition-colors"
              >
                Switch to {viewRole === 'tenant' ? 'Landlord View' : 'Tenant View'} &rarr;
              </button>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
