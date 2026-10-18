import React, { useState, useEffect } from 'react';
import { X, Receipt, Loader2 } from 'lucide-react';
import type { Tenancy, PaymentMethod } from '../../types';
import { formatINR } from '../../services/tenantService';

interface LandlordRecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenancies: Tenancy[];
  onSubmit: (data: {
    tenancyId: string;
    tenantId: string;
    billingPeriod: string;
    amountDue: number;
    amountPaid: number;
    paymentMethod: PaymentMethod;
    transactionRef: string;
    notes?: string;
  }) => Promise<void>;
}

export const LandlordRecordPaymentModal: React.FC<LandlordRecordPaymentModalProps> = ({
  isOpen,
  onClose,
  tenancies,
  onSubmit,
}) => {
  const [selectedTenancyId, setSelectedTenancyId] = useState(tenancies[0]?.id || '');
  const [billingPeriod, setBillingPeriod] = useState(() => {
    const d = new Date();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
  });
  const [amountPaid, setAmountPaid] = useState(() => String(tenancies[0]?.rent_amount || 25000));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (tenancies.length > 0 && !selectedTenancyId) {
      setSelectedTenancyId(tenancies[0].id);
      if (tenancies[0].rent_amount) {
        setAmountPaid(String(tenancies[0].rent_amount));
      }
    }
  }, [tenancies, selectedTenancyId]);

  if (!isOpen) return null;

  const currentEffectiveTenancyId = selectedTenancyId || (tenancies.length > 0 ? tenancies[0].id : '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentEffectiveTenancyId) {
      setError('Please select a tenancy.');
      return;
    }
    const paidNum = parseFloat(amountPaid);
    if (isNaN(paidNum) || paidNum <= 0) {
      setError('Please enter a valid amount.');
      return;
    }

    const currentTen = tenancies.find(t => t.id === currentEffectiveTenancyId);
    if (!currentTen) {
      setError('Invalid tenancy selected.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        tenancyId: currentTen.id,
        tenantId: currentTen.tenant_id,
        billingPeriod,
        amountDue: currentTen.rent_amount,
        amountPaid: paidNum,
        paymentMethod,
        transactionRef: transactionRef.trim() || `MANUAL-${Date.now().toString().slice(-6)}`,
        notes: notes.trim(),
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to record payment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-navy-900 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-elevated border border-slate-200 dark:border-navy-800 relative">
        
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Record Offline Rent Receipt
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Acknowledge rent received via Bank Transfer, UPI, or Cash
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/50">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Tenant &amp; Unit *
            </label>
            <select
              value={currentEffectiveTenancyId}
              onChange={(e) => {
                setSelectedTenancyId(e.target.value);
                const t = tenancies.find(item => item.id === e.target.value);
                if (t) setAmountPaid(String(t.rent_amount));
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            >
              {tenancies.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tenant?.full_name || t.tenant?.email || 'Tenant'} - {t.property?.name || 'Property'} (₹{t.rent_amount?.toLocaleString('en-IN')})
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-navy-850 rounded-xl border border-slate-200 dark:border-navy-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <div className="flex justify-between font-medium">
              <span>Standard Monthly Rent:</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {formatINR(tenancies.find(t => t.id === currentEffectiveTenancyId)?.rent_amount || 0)}
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              Note: This is an application record of rent acknowledged by the landlord. RentShield records this entry for tenancy ledger bookkeeping and does not process bank transactions automatically.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Billing Period *
              </label>
              <input
                type="text"
                required
                value={billingPeriod}
                onChange={(e) => setBillingPeriod(e.target.value)}
                placeholder="e.g. October 2026"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Amount Received (₹) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="500"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Payment Method *
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            >
              <option value="UPI">UPI (Google Pay, PhonePe, Paytm)</option>
              <option value="NetBanking">NetBanking / NEFT / RTGS</option>
              <option value="Cash">Cash (Manual Collection)</option>
              <option value="Cheque">Bank Cheque</option>
              <option value="Credit/Debit Card">Debit / Credit Card</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Transaction / Reference ID
            </label>
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g. UTR-982103492 or Cash Receipt"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Notes / Remarks
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Cleared via HDFC Bank"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-850 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Recording Payment...</span>
                </>
              ) : (
                <span>Confirm &amp; Issue Receipt</span>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
