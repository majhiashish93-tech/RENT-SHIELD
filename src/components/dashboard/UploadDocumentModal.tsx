import React, { useState } from 'react';
import { X, FileText, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import type { DbDocumentType } from '../../types';

interface UploadDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenancyId: string;
  onSubmit: (params: {
    tenancyId: string;
    name: string;
    documentType: DbDocumentType;
    fileSize?: string;
  }) => Promise<{ success: boolean; error?: string }>;
}

export const UploadDocumentModal: React.FC<UploadDocumentModalProps> = ({
  isOpen,
  onClose,
  tenancyId,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [documentType, setDocumentType] = useState<DbDocumentType>('lease_agreement');
  const [fileSize, setFileSize] = useState('2.1 MB');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a document title or description.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    const res = await onSubmit({
      tenancyId,
      name: name.trim(),
      documentType,
      fileSize,
    });
    setIsSubmitting(false);

    if (res.success) {
      setName('');
      onClose();
    } else {
      setError(res.error || 'Failed to upload document');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden">
        
        {/* Header */}
        <div className="bg-navy-900 text-white p-5 flex items-center justify-between border-b border-navy-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Upload Rental Document</h3>
              <p className="text-xs text-slate-300">Store cryptographically verifiable tenancy contracts & records</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Document Title / Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder="e.g. Registered Rental Agreement (Signed Copy)"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Classification / Category
              </label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value as DbDocumentType)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="lease_agreement">Lease Agreement / Addendum</option>
                <option value="rent_receipt">Tax-Compliant Rent Receipt</option>
                <option value="id_verification">ID Verification (PAN / Aadhaar)</option>
                <option value="move_in_inspection">Move-In Condition Inspection</option>
                <option value="utility_bill">Utility Billing Record</option>
                <option value="other">Other Official Document</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                File Size Estimate
              </label>
              <input
                type="text"
                value={fileSize}
                onChange={(e) => setFileSize(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="e.g. 2.4 MB"
              />
            </div>
          </div>

          {/* Drag & Drop Simulation Box */}
          <div className="border-2 border-dashed border-slate-200 dark:border-navy-700 rounded-xl p-4 text-center bg-slate-50/50 dark:bg-navy-950/50">
            <FileText className="w-8 h-8 text-teal-500 mx-auto mb-2 opacity-80" />
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              PDF, JPG, PNG or DOCX documents supported
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Encrypted and access-controlled by Row Level Security
            </p>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Securing & Uploading...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Register Document</span>
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
