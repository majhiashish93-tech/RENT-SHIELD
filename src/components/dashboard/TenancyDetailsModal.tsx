import React, { useState } from 'react';
import { 
  X, 
  FileCheck2, 
  User, 
  Building2, 
  ShieldAlert, 
  AlertTriangle, 
  Loader2, 
  Ban 
} from 'lucide-react';
import type { Tenancy, PropertyUnit } from '../../types';
import { formatINR, formatDateIN } from '../../services/tenantService';

interface TenancyDetailsModalProps {
  isOpen: boolean;
  tenancy: Tenancy | null;
  units: PropertyUnit[];
  onClose: () => void;
  onTerminate: (tenancyId: string, unitId?: string, reason?: string) => Promise<void>;
}

export const TenancyDetailsModal: React.FC<TenancyDetailsModalProps> = ({
  isOpen,
  tenancy,
  units,
  onClose,
  onTerminate,
}) => {
  const [showConfirmTerminate, setShowConfirmTerminate] = useState(false);
  const [terminationReason, setTerminationReason] = useState('');
  const [isTerminating, setIsTerminating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !tenancy) return null;

  const isActive = tenancy.status === 'active';
  const unit = units.find(u => u.id === tenancy.property_unit_id);
  const unitLabel = unit ? `Unit ${unit.unit_number}` : tenancy.property?.unit_number || 'Primary Unit';

  const handleConfirmTerminate = async () => {
    setIsTerminating(true);
    setError(null);
    try {
      await onTerminate(tenancy.id, tenancy.property_unit_id, terminationReason);
      setShowConfirmTerminate(false);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to terminate tenancy.');
    } finally {
      setIsTerminating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-navy-900 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-elevated border border-slate-200 dark:border-navy-800 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Tenancy Contract
              </h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                isActive
                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-400'
              }`}>
                {isActive ? 'Active Lease' : 'Terminated / Concluded'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Contract ID: <span className="font-mono text-[10px]">{tenancy.id.slice(0, 12)}...</span>
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Contract Details Cards */}
        <div className="space-y-4">
          {/* Tenant Details */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Authorized Tenant</span>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {tenancy.tenant?.full_name || 'Registered Tenant'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {tenancy.tenant?.email}
              </p>
            </div>
          </div>

          {/* Property & Unit Details */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Leased Property</span>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                {tenancy.property?.name || 'Property'} &bull; <span className="text-teal-600 dark:text-teal-400">{unitLabel}</span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tenancy.property?.address}, {tenancy.property?.city}
              </p>
            </div>
          </div>

          {/* Financial Terms */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Monthly Rent</span>
              <p className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                {formatINR(tenancy.rent_amount)}
              </p>
              <p className="text-[10px] text-slate-400">Due {tenancy.due_day_of_month}th of month</p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Security Deposit</span>
              <p className="text-base font-bold text-teal-600 dark:text-teal-400 mt-1">
                {formatINR(tenancy.property?.security_deposit || 0)}
              </p>
              <p className="text-[10px] text-slate-400">Held in escrow</p>
            </div>
          </div>

          {/* Lease Terms */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Lease Start Date:</span>
              <strong className="text-slate-800 dark:text-slate-200">{formatDateIN(tenancy.start_date)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Lease End Date:</span>
              <strong className="text-slate-800 dark:text-slate-200">
                {tenancy.end_date ? formatDateIN(tenancy.end_date) : 'Open-ended / Indefinite'}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Agreement Registered:</span>
              <span className="text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                {formatDateIN(tenancy.created_at)}
              </span>
            </div>
          </div>

          {/* Termination Confirmation or Action */}
          {isActive && (
            <div className="pt-2">
              {showConfirmTerminate ? (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 space-y-3">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-rose-900 dark:text-rose-200">
                        Confirm Lease Termination?
                      </p>
                      <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5 leading-relaxed">
                        This updates the tenancy status to <strong>terminated</strong> and marks {unitLabel} as <strong>vacant</strong>. All historical rent records and payment receipts are preserved for legal and financial audit.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-rose-800 dark:text-rose-300 mb-1">
                      Termination Reason / Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={terminationReason}
                      onChange={(e) => setTerminationReason(e.target.value)}
                      placeholder="e.g. Lease expired, tenant relocated"
                      className="w-full px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-navy-900 text-xs text-slate-800 dark:text-slate-200 outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowConfirmTerminate(false)}
                      disabled={isTerminating}
                      className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-navy-800/60 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmTerminate}
                      disabled={isTerminating}
                      className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {isTerminating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                      <span>Confirm Termination</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowConfirmTerminate(true)}
                  className="w-full py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                >
                  <Ban className="w-4 h-4" />
                  <span>Terminate Tenancy Agreement</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
