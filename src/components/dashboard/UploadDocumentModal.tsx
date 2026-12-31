import React, { useState, useRef } from 'react';
import { X, FileText, Upload, CheckCircle2, AlertCircle, Loader2, Trash2, ShieldCheck } from 'lucide-react';
import type { DbDocumentType, Tenancy } from '../../types';
import {
  formatFileSize,
  validateRentalDocumentFile,
  MAX_DOCUMENT_SIZE_BYTES,
} from '../../services/documentNotificationService';

interface UploadDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenancyId: string;
  tenancies?: Tenancy[];
  onSubmit: (params: {
    tenancyId: string;
    propertyId?: string | null;
    name: string;
    documentType: DbDocumentType;
    file: File;
    notes?: string;
  }) => Promise<{ success: boolean; error?: string }>;
}

export const UploadDocumentModal: React.FC<UploadDocumentModalProps> = ({
  isOpen,
  onClose,
  tenancyId,
  tenancies,
  onSubmit,
}) => {
  const [selectedTenancyId, setSelectedTenancyId] = useState(tenancyId || '');
  const [name, setName] = useState('');
  const [documentType, setDocumentType] = useState<DbDocumentType>('lease_agreement');
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const effectiveTenancyId =
    selectedTenancyId || tenancyId || (tenancies && tenancies.length > 0 ? tenancies[0].id : '');
  const activeTenancy = tenancies?.find(t => t.id === effectiveTenancyId);

  const handleFileSelection = (file: File | null | undefined) => {
    const validationErr = validateRentalDocumentFile(file);
    if (validationErr) {
      setError(validationErr);
      setSelectedFile(null);
      return;
    }
    if (!file) return;
    setError(null);
    setSelectedFile(file);
    if (!name.trim()) {
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setName(baseName);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelection(e.dataTransfer.files?.[0]);
  };

  const resetAndClose = () => {
    setName('');
    setNotes('');
    setSelectedFile(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTenancyId) {
      setError('Please select a tenancy to associate this document with.');
      return;
    }
    if (!name.trim()) {
      setError('Please provide a document title.');
      return;
    }
    const fileErr = validateRentalDocumentFile(selectedFile);
    if (fileErr || !selectedFile) {
      setError(fileErr || 'Please attach a document file.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const res = await onSubmit({
      tenancyId: effectiveTenancyId,
      propertyId: activeTenancy?.property_id || null,
      name: name.trim(),
      documentType,
      file: selectedFile,
      notes: notes.trim() || undefined,
    });

    setIsSubmitting(false);

    if (res.success) {
      resetAndClose();
    } else {
      setError(res.error || 'Failed to upload document.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg max-h-[92vh] flex flex-col bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden">
        {/* Header */}
        <div className="bg-navy-900 text-white p-5 flex items-center justify-between border-b border-navy-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Upload Private Rental Document</h3>
              <p className="text-xs text-slate-300">
                Stored in private Supabase Storage with Row-Level Security
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {tenancies && tenancies.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Associated Property &amp; Tenancy *
              </label>
              <select
                value={effectiveTenancyId}
                onChange={(e) => setSelectedTenancyId(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {tenancies.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.property?.name || 'Property'}
                    {t.property?.unit_number ? ` (${t.property.unit_number})` : ''} —{' '}
                    {t.tenant?.full_name || 'Tenant'}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Document Title *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder="e.g. Signed Rental Agreement 2026–2027"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Classification / Category *
            </label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value as DbDocumentType)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="lease_agreement">Lease Agreement / Addendum (Protected Record)</option>
              <option value="rent_receipt">Rent Receipt (Protected Record)</option>
              <option value="utility_bill">Utility Bill Invoice (Protected Record)</option>
              <option value="move_in_inspection">Move-In Inspection Report (Protected Record)</option>
              <option value="id_verification">ID Verification (Protected Record)</option>
              <option value="other">Other Supporting Document</option>
            </select>
          </div>

          {/* Real File Picker & Drag/Drop Zone */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select File *
            </label>

            {!selectedFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/30'
                    : 'border-slate-200 dark:border-navy-700 hover:border-teal-500 bg-slate-50/50 dark:bg-navy-950/50'
                }`}
              >
                <Upload className="w-7 h-7 text-teal-500 mx-auto mb-2 opacity-90" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Click to choose a file or drag and drop here
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  PDF, JPG, PNG, WEBP, DOC, DOCX, TXT • Max {formatFileSize(MAX_DOCUMENT_SIZE_BYTES)}
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-teal-100 dark:bg-teal-900/70 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatFileSize(selectedFile.size)} • {selectedFile.type || 'Validated file'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  aria-label="Remove selected file"
                  className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.txt,application/pdf,image/jpeg,image/png,image/webp,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              className="hidden"
              onChange={(e) => handleFileSelection(e.target.files?.[0])}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder="Optional reference or handover note..."
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-100/80 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-teal-500 shrink-0 mt-0.5" />
            <span>
              Files are private (never publicly accessible) and served only through short-lived signed URLs to authorized tenancy participants.
            </span>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedFile}
              className="px-4 py-2 text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Uploading to Vault...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Upload Securely</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
