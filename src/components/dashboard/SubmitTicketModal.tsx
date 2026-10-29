import React, { useState, useRef } from 'react';
import {
  X,
  Wrench,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Upload,
  Paperclip,
  Trash2,
  ShieldAlert
} from 'lucide-react';
import type { TicketCategory, TicketPriority } from '../../types/database';

interface SubmitTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenancyId: string;
  unitLabel: string;
  onSubmit: (params: {
    tenancyId: string;
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
    attachmentFile?: File | null;
  }) => Promise<{ success: boolean; error?: string }>;
}

export const SubmitTicketModal: React.FC<SubmitTicketModalProps> = ({
  isOpen,
  onClose,
  tenancyId,
  unitLabel,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TicketCategory>('Plumbing');
  const [priority, setPriority] = useState<TicketPriority>('Medium');
  const [description, setDescription] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError('Selected file exceeds the 10MB limit.');
      return;
    }

    setAttachmentFile(file);
    setError(null);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setPreviewUrl(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setPreviewUrl(null);
    }
  };

  const removeAttachment = () => {
    setAttachmentFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a complaint summary / title.');
      return;
    }
    if (!description.trim()) {
      setError('Please provide a detailed description so the technician is prepared.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const res = await onSubmit({
      tenancyId,
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      attachmentFile,
    });

    setIsSubmitting(false);

    if (res.success) {
      setTitle('');
      setDescription('');
      setAttachmentFile(null);
      setPreviewUrl(null);
      onClose();
    } else {
      setError(res.error || 'Failed to submit complaint');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-navy-950/75 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg max-h-[92vh] flex flex-col bg-white dark:bg-navy-900 rounded-3xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 text-white p-5 sm:p-6 flex items-center justify-between border-b border-navy-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/20 text-teal-400 flex items-center justify-center border border-teal-500/30">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">File Maintenance Complaint</h3>
              <p className="text-xs text-slate-300">Unit: <strong className="text-teal-300">{unitLabel}</strong> &bull; Direct to Landlord</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Issue Summary / Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
              placeholder="e.g. Master bathroom tap leaking continuously"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="Plumbing">🚰 Plumbing &amp; Pipes</option>
                <option value="Electrical">⚡ Electricity &amp; Wiring</option>
                <option value="Water">💧 Water Shortage / Quality</option>
                <option value="Cleaning">🧹 Cleaning &amp; Sanitization</option>
                <option value="Structural Damage">🏚️ Structural Damage / Seepage</option>
                <option value="Security">🔒 Security &amp; Door Locks</option>
                <option value="Appliance">🔌 Home Appliances</option>
                <option value="HVAC">❄️ Air Conditioning / HVAC</option>
                <option value="Other">📦 Other Maintenance</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Urgency / Priority <span className="text-rose-500">*</span>
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold"
              >
                <option value="Low">Low — Routine maintenance</option>
                <option value="Medium">Medium — Standard repair within 48h</option>
                <option value="High">High — Essential service impacted</option>
                <option value="Urgent">Urgent — Active hazard / major leak</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Detailed Description &amp; Location in Unit <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 leading-relaxed"
              placeholder="Describe when the issue started, the specific room or appliance, and when you are available for technician inspection..."
            />
          </div>

          {/* Optional Attachment Section */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Supporting Photo or Inspection Document (Optional)
            </label>

            {!attachmentFile ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-4 border-2 border-dashed border-slate-200 dark:border-navy-700 hover:border-teal-500 dark:hover:border-teal-500 rounded-2xl cursor-pointer text-center transition-colors bg-slate-50/50 dark:bg-navy-950/40"
              >
                <Upload className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Click to upload image or PDF attachment
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  JPEG, PNG, WEBP, or PDF up to 10MB &bull; Stored in private RLS Supabase bucket
                </p>
              </div>
            ) : (
              <div className="p-3 bg-teal-50 dark:bg-teal-950/40 rounded-2xl border border-teal-200 dark:border-teal-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 truncate">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Upload preview"
                      className="w-10 h-10 rounded-xl object-cover border border-teal-300 dark:border-teal-700 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                      <Paperclip className="w-4 h-4" />
                    </div>
                  )}
                  <div className="truncate">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {attachmentFile.name}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {(attachmentFile.size / 1024).toFixed(0)} KB &bull; Ready to upload
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={removeAttachment}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors"
                  title="Remove attachment"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {/* Privacy & Security Note */}
          <div className="p-3 rounded-xl bg-slate-100/70 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-teal-500 shrink-0" />
            <span>Complaint creates an auditable record in PostgreSQL with strict Row-Level Security.</span>
          </div>

          {/* Form Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white rounded-xl shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Dispatching Complaint...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Submit to Property Management</span>
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
