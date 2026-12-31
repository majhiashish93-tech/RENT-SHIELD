import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  History,
  Send,
  Paperclip,
  RotateCcw,
  Loader2,
  ExternalLink,
  FileText
} from 'lucide-react';
import type {
  DbMaintenanceTicket,
  TicketStatus,
  TicketPriority,
  TicketMessage
} from '../../types/database';
import {
  fetchComplaintDetails,
  updateComplaintStatus,
  reopenComplaint,
  addTicketMessage,
  subscribeToTicketUpdates,
  getAttachmentSignedUrl
} from '../../services/maintenanceService';
import { formatDateIN } from '../../services/tenantService';

interface ComplaintDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketId: string | null;
  currentUserId: string;
  currentUserRole: 'tenant' | 'landlord';
  onTicketUpdated: () => void;
}

export const ComplaintDetailsModal: React.FC<ComplaintDetailsModalProps> = ({
  isOpen,
  onClose,
  ticketId,
  currentUserId,
  currentUserRole,
  onTicketUpdated,
}) => {
  const [ticket, setTicket] = useState<DbMaintenanceTicket | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'timeline' | 'messages'>('details');

  // Messages state
  const [replyText, setReplyText] = useState('');
  const [replyFile, setReplyFile] = useState<File | null>(null);
  const [isSendingReply, setIsSendingReply] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Status update state (Landlord)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusAction, setStatusAction] = useState<TicketStatus | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [targetPriority, setTargetPriority] = useState<TicketPriority>('Medium');

  // Reopen state (Tenant)
  const [isReopening, setIsReopening] = useState(false);
  const [showReopenBox, setShowReopenBox] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  // Attachment signed URL
  const [signedAttachmentUrl, setSignedAttachmentUrl] = useState<string | null>(null);

  // Load ticket details
  const loadTicket = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);
    const res = await fetchComplaintDetails(id);
    if (res.data) {
      setTicket(res.data);
      setTargetPriority(res.data.priority);
      if (res.data.attachment_url) {
        setSignedAttachmentUrl(res.data.attachment_url);
      } else if (res.data.attachment_path) {
        const url = await getAttachmentSignedUrl(res.data.attachment_path);
        setSignedAttachmentUrl(url || null);
      } else {
        setSignedAttachmentUrl(null);
      }
    } else {
      setError(res.error || 'Failed to load complaint details');
      setSignedAttachmentUrl(null);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!isOpen || !ticketId) return;

    let active = true;
    // Reset stale ticket-scoped state asynchronously to avoid cascading sync renders & cross-ticket leaks
    const timer = window.setTimeout(() => {
      if (!active) return;
      setTicket(null);
      setSignedAttachmentUrl(null);
      setError(null);
      setActiveTab('details');
      setShowReopenBox(false);
      setReopenReason('');
      setStatusAction(null);
      setResolutionNotes('');
      setReplyText('');
      setReplyFile(null);
      void loadTicket(ticketId);
    }, 0);

    const unsubscribe = subscribeToTicketUpdates(ticketId, () => {
      if (active) void loadTicket(ticketId);
    });

    return () => {
      active = false;
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [isOpen, ticketId, loadTicket]);

  useEffect(() => {
    if (activeTab === 'messages') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [ticket?.messages, activeTab]);

  if (!isOpen) return null;

  // Handle Landlord status change
  const handleUpdateStatus = async (newStatus: TicketStatus) => {
    if (!ticket) return;
    if (newStatus === 'Resolved' && !resolutionNotes.trim()) {
      setError('Please provide resolution notes before marking complaint as Resolved.');
      return;
    }

    setIsUpdatingStatus(true);
    setError(null);

    const res = await updateComplaintStatus({
      ticketId: ticket.id,
      userId: currentUserId,
      newStatus,
      resolutionNotes: resolutionNotes.trim() || undefined,
      priority: targetPriority !== ticket.priority ? targetPriority : undefined,
      ticketNumber: ticket.ticket_number,
      tenantId: ticket.tenancy?.tenant_id,
    });

    setIsUpdatingStatus(false);
    if (res.success) {
      setStatusAction(null);
      setResolutionNotes('');
      await loadTicket(ticket.id);
      onTicketUpdated();
    } else {
      setError(res.error || 'Failed to update status');
    }
  };

  // Handle Tenant Reopen
  const handleReopen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !reopenReason.trim()) return;

    setIsReopening(true);
    setError(null);

    const res = await reopenComplaint({
      ticketId: ticket.id,
      userId: currentUserId,
      reopenReason: reopenReason.trim(),
      ticketNumber: ticket.ticket_number,
      landlordId: ticket.tenancy?.landlord_id,
    });

    setIsReopening(false);
    if (res.success) {
      setShowReopenBox(false);
      setReopenReason('');
      await loadTicket(ticket.id);
      onTicketUpdated();
    } else {
      setError(res.error || 'Failed to reopen complaint');
    }
  };

  // Handle Sending a Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !replyText.trim()) return;

    setIsSendingReply(true);
    setError(null);

    const recipientUserId = currentUserRole === 'tenant'
      ? ticket.tenancy?.landlord_id
      : ticket.tenancy?.tenant_id;

    const res = await addTicketMessage({
      ticketId: ticket.id,
      senderId: currentUserId,
      senderRole: currentUserRole,
      message: replyText.trim(),
      attachmentFile: replyFile,
      tenancyId: ticket.tenancy_id,
      recipientUserId,
      ticketNumber: ticket.ticket_number,
    });

    setIsSendingReply(false);
    if (res.data) {
      setReplyText('');
      setReplyFile(null);
      await loadTicket(ticket.id);
      onTicketUpdated();
    } else {
      setError(res.error || 'Failed to send message');
    }
  };

  const getStatusBadge = (status: TicketStatus) => {
    switch (status) {
      case 'Resolved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>Resolved</span>
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
            <Clock className="w-3.5 h-3.5 text-blue-500" />
            <span>In Progress</span>
          </span>
        );
      case 'Reopened':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
            <RotateCcw className="w-3.5 h-3.5 text-purple-500" />
            <span>Reopened</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>Submitted</span>
          </span>
        );
    }
  };

  const getPriorityBadge = (priority: TicketPriority) => {
    switch (priority) {
      case 'Urgent':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
            Urgent
          </span>
        );
      case 'High':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            High
          </span>
        );
      case 'Medium':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-navy-700">
            Medium
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider bg-slate-50 dark:bg-navy-850 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-navy-700">
            Low
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-navy-950/75 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-white dark:bg-navy-900 rounded-3xl shadow-elevated border border-slate-200 dark:border-navy-800 overflow-hidden">
        
        {/* Top Header */}
        <div className="bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 text-white p-5 sm:p-6 border-b border-navy-800 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/30">
                  #{ticket?.ticket_number || 'LOADING'}
                </span>
                {ticket && getStatusBadge(ticket.status)}
                {ticket && getPriorityBadge(ticket.priority)}
                <span className="text-[11px] px-2 py-0.5 rounded bg-white/10 text-slate-200 font-medium">
                  {ticket?.category}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight mt-1">
                {ticket?.title || 'Maintenance Complaint'}
              </h2>
              <p className="text-xs text-slate-300 flex items-center gap-1.5 flex-wrap">
                <span>Reported {ticket ? formatDateIN(ticket.reported_date) : '...'}</span>
                <span>&bull;</span>
                <span>Unit: <strong className="text-teal-300">{ticket?.tenancy?.unit?.unit_number ? `Unit ${ticket.tenancy.unit.unit_number}` : ticket?.tenancy?.property?.unit_number || 'Unit 1'}</strong></span>
                <span>&bull;</span>
                <span>{ticket?.tenancy?.property?.name || 'Property'}</span>
              </p>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 mt-5 border-t border-navy-800/80 pt-3">
            <button
              onClick={() => setActiveTab('details')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'details'
                  ? 'bg-teal-500 text-navy-950 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-800/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Details &amp; Attachment</span>
            </button>

            <button
              onClick={() => setActiveTab('timeline')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'timeline'
                  ? 'bg-teal-500 text-navy-950 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-800/60'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Status Timeline ({ticket?.history?.length || 1})</span>
            </button>

            <button
              onClick={() => setActiveTab('messages')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'messages'
                  ? 'bg-teal-500 text-navy-950 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-navy-800/60'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Discussion ({ticket?.messages?.length || 0})</span>
            </button>
          </div>
        </div>

        {/* Error notification */}
        {error && (
          <div className="p-3 mx-6 mt-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {isLoading && !ticket ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-teal-500 mb-2" />
              <p className="text-xs">Retrieving verified complaint dossier...</p>
            </div>
          ) : ticket ? (
            <>
              {/* TAB 1: DETAILS & ATTACHMENTS */}
              {activeTab === 'details' && (
                <div className="space-y-6 animate-fadeIn">
                  
                  {/* Issue Description */}
                  <div className="bg-slate-50 dark:bg-navy-950/50 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-navy-800">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      Reported Issue Description
                    </h4>
                    <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {ticket.description || 'No detailed description recorded.'}
                    </p>
                  </div>

                  {/* Resolution Notes / Status Overview */}
                  {ticket.resolution_notes && (
                    <div className="bg-emerald-50/70 dark:bg-emerald-950/30 rounded-2xl p-4 sm:p-5 border border-emerald-200 dark:border-emerald-800/50">
                      <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs uppercase tracking-wider mb-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span>Official Resolution Summary</span>
                      </div>
                      <p className="text-sm text-emerald-900 dark:text-emerald-200 whitespace-pre-wrap">
                        {ticket.resolution_notes}
                      </p>
                      {ticket.resolved_at && (
                        <p className="text-[11px] text-emerald-700/70 dark:text-emerald-400/60 mt-2">
                          Verified on {formatDateIN(ticket.resolved_at)}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Reopening details if reopened */}
                  {ticket.status === 'Reopened' && ticket.reopened_reason && (
                    <div className="bg-purple-50/70 dark:bg-purple-950/30 rounded-2xl p-4 sm:p-5 border border-purple-200 dark:border-purple-800/50">
                      <div className="flex items-center gap-2 text-purple-800 dark:text-purple-300 font-bold text-xs uppercase tracking-wider mb-1">
                        <RotateCcw className="w-4 h-4 text-purple-500" />
                        <span>Tenant Reopening Notice</span>
                      </div>
                      <p className="text-sm text-purple-900 dark:text-purple-200">
                        {ticket.reopened_reason}
                      </p>
                      {ticket.reopened_at && (
                        <p className="text-[11px] text-purple-700/70 dark:text-purple-400/60 mt-1">
                          Reopened on {formatDateIN(ticket.reopened_at)}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Attachment Section */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3">
                      Supporting Photo / Document Attachment
                    </h4>
                    {ticket.attachment_path || signedAttachmentUrl ? (
                      <div className="p-4 rounded-2xl bg-white dark:bg-navy-950 border border-slate-200 dark:border-navy-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-600 dark:text-teal-400 shrink-0">
                            <Paperclip className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-xs">
                              {ticket.attachment_name || 'Inspection Photo / Document'}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              PostgreSQL RLS Protected &bull; Authorized Signed URL
                            </p>
                          </div>
                        </div>

                        {signedAttachmentUrl ? (
                          <div className="flex items-center gap-2">
                            {signedAttachmentUrl.startsWith('data:image') || signedAttachmentUrl.includes('.png') || signedAttachmentUrl.includes('.jpg') || signedAttachmentUrl.includes('.jpeg') || signedAttachmentUrl.includes('.webp') ? (
                              <a
                                href={signedAttachmentUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center gap-1.5 transition-colors"
                              >
                                <span>Preview Photo</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            ) : null}
                            <a
                              href={signedAttachmentUrl}
                              download={ticket.attachment_name || 'complaint_attachment'}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-750 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center gap-1.5 transition-colors"
                            >
                              <span>Download File</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        ) : (
                          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                            Authorized link unavailable — check storage permissions
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="p-6 text-center rounded-2xl border border-dashed border-slate-200 dark:border-navy-800 text-slate-400 text-xs">
                        No initial photo or file attached by tenant.
                      </div>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-4 border-t border-slate-100 dark:border-navy-800 flex flex-wrap items-center justify-between gap-3">
                    
                    {/* TENANT ACTION: REOPEN COMPLAINT */}
                    {currentUserRole === 'tenant' && ticket.status === 'Resolved' && (
                      <div>
                        {!showReopenBox ? (
                          <button
                            onClick={() => setShowReopenBox(true)}
                            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Issue Not Fixed? Reopen Complaint</span>
                          </button>
                        ) : (
                          <form onSubmit={handleReopen} className="p-4 bg-purple-50/50 dark:bg-purple-950/30 rounded-2xl border border-purple-200 dark:border-purple-800 space-y-3 max-w-lg">
                            <h5 className="font-bold text-xs text-purple-900 dark:text-purple-200">
                              Reason for Reopening:
                            </h5>
                            <textarea
                              rows={2}
                              value={reopenReason}
                              onChange={(e) => setReopenReason(e.target.value)}
                              required
                              placeholder="e.g. Water leak reoccurred after technician left this morning..."
                              className="w-full px-3 py-2 text-xs rounded-xl border border-purple-300 dark:border-purple-800 bg-white dark:bg-navy-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="submit"
                                disabled={isReopening}
                                className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1"
                              >
                                {isReopening ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
                                <span>Confirm Reopen</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowReopenBox(false)}
                                className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}

                    {/* LANDLORD ACTIONS: ADVANCE STATUS OR RESOLVE */}
                    {currentUserRole === 'landlord' && (
                      <div className="w-full space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Landlord Management Actions:
                          </span>
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5">
                              <label htmlFor="ticket-priority-select" className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                Priority:
                              </label>
                              <select
                                id="ticket-priority-select"
                                value={targetPriority}
                                onChange={(e) => setTargetPriority(e.target.value as TicketPriority)}
                                className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-800 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                              >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Urgent">Urgent</option>
                              </select>
                              {targetPriority !== ticket.priority && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(ticket.status)}
                                  disabled={isUpdatingStatus}
                                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 dark:bg-navy-700 dark:hover:bg-navy-600 text-white rounded-xl text-[11px] font-bold transition-all disabled:opacity-50"
                                >
                                  Save Priority
                                </button>
                              )}
                            </div>

                            {ticket.status !== 'In Progress' && ticket.status !== 'Resolved' && (
                              <button
                                onClick={() => handleUpdateStatus('In Progress')}
                                disabled={isUpdatingStatus}
                                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                              >
                                <Clock className="w-3.5 h-3.5" />
                                <span>Mark In Progress</span>
                              </button>
                            )}

                            {ticket.status !== 'Resolved' && (
                              <button
                                onClick={() => setStatusAction('Resolved')}
                                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Resolve Complaint</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {statusAction === 'Resolved' && (
                          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800 space-y-3 animate-fadeIn">
                            <div>
                              <label className="block text-xs font-bold text-emerald-900 dark:text-emerald-200 mb-1">
                                Resolution Notes &amp; Verification (Required):
                              </label>
                              <textarea
                                rows={2}
                                value={resolutionNotes}
                                onChange={(e) => setResolutionNotes(e.target.value)}
                                placeholder="e.g. Replaced water valve gasket and verified zero leakage with tenant."
                                className="w-full px-3 py-2 text-xs rounded-xl border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-navy-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                              />
                            </div>
                            <div className="flex items-center gap-2 justify-end">
                              <button
                                type="button"
                                onClick={() => setStatusAction(null)}
                                className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus('Resolved')}
                                disabled={isUpdatingStatus || !resolutionNotes.trim()}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5"
                              >
                                {isUpdatingStatus ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                                <span>Confirm Resolution</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* TAB 2: STATUS AUDIT TIMELINE */}
              {activeTab === 'timeline' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="border-l-2 border-teal-500/40 dark:border-teal-500/30 ml-3.5 pl-6 space-y-6 relative">
                    {ticket.history && ticket.history.length > 0 ? (
                      ticket.history.map((step, idx) => (
                        <div key={step.id || idx} className="relative group">
                          {/* Dot indicator */}
                          <div className="absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full bg-teal-500 border-2 border-white dark:border-navy-900 shadow-sm" />
                          
                          <div className="bg-slate-50 dark:bg-navy-950/60 p-4 rounded-2xl border border-slate-200 dark:border-navy-800 space-y-1.5">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                                <span>Status changed to</span>
                                {getStatusBadge(step.new_status)}
                              </span>
                              <span className="text-[11px] text-slate-400 font-mono">
                                {formatDateIN(step.created_at)}
                              </span>
                            </div>

                            {step.notes && (
                              <p className="text-xs text-slate-600 dark:text-slate-300">
                                {step.notes}
                              </p>
                            )}

                            {step.changed_by_profile && (
                              <p className="text-[10px] text-slate-400">
                                Updated by: {step.changed_by_profile.full_name || step.changed_by_profile.email} ({step.changed_by_profile.role})
                              </p>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-xs text-slate-400">
                        Initial complaint submitted. Awaiting review.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: CONVERSATION TRAIL & FOLLOW-UP MESSAGES */}
              {activeTab === 'messages' && (
                <div className="space-y-4 flex flex-col h-[400px] animate-fadeIn">
                  
                  {/* Messages Scroll Area */}
                  <div className="flex-1 overflow-y-auto space-y-3 p-2">
                    {(!ticket.messages || ticket.messages.length === 0) ? (
                      <div className="py-12 text-center text-slate-400 text-xs">
                        <MessageSquare className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                        <p className="font-semibold">No follow-up messages yet</p>
                        <p className="text-[11px]">Send a message below to communicate directly between tenant and landlord.</p>
                      </div>
                    ) : (
                      ticket.messages.map((msg: TicketMessage) => {
                        const isOwn = msg.sender_id === currentUserId;
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[85%] ${isOwn ? 'ml-auto' : 'mr-auto'}`}
                          >
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-0.5 px-1">
                              <span className="capitalize font-semibold text-slate-600 dark:text-slate-300">
                                {msg.sender_role}
                              </span>
                              <span>&bull;</span>
                              <span>{formatDateIN(msg.created_at)}</span>
                            </div>

                            <div
                              className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                                isOwn
                                  ? 'bg-teal-600 text-white rounded-br-none shadow-xs'
                                  : 'bg-slate-100 dark:bg-navy-800 text-slate-900 dark:text-white rounded-bl-none border border-slate-200 dark:border-navy-700'
                              }`}
                            >
                              <p className="whitespace-pre-wrap">{msg.message}</p>
                              {msg.attachment_name && (
                                <div className="mt-2 pt-2 border-t border-white/20 dark:border-navy-700 flex items-center gap-1 text-[11px] opacity-90">
                                  <Paperclip className="w-3 h-3" />
                                  <span>{msg.attachment_name}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Message Input Box */}
                  <form onSubmit={handleSendMessage} className="pt-2 border-t border-slate-200 dark:border-navy-800 flex items-center gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Reply as ${currentUserRole}...`}
                      className="flex-1 px-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />

                    <label className="p-2.5 rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-slate-500 cursor-pointer transition-colors" title="Attach file">
                      <Paperclip className="w-4 h-4" />
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => setReplyFile(e.target.files?.[0] || null)}
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={isSendingReply || !replyText.trim()}
                      className="px-4 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                    >
                      {isSendingReply ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>Send</span>
                    </button>
                  </form>

                  {replyFile && (
                    <div className="flex items-center justify-between px-3 py-1 bg-teal-50 dark:bg-teal-950/40 rounded-lg text-[11px] text-teal-800 dark:text-teal-300">
                      <span className="truncate max-w-xs">Attached: {replyFile.name}</span>
                      <button
                        type="button"
                        onClick={() => setReplyFile(null)}
                        className="text-teal-600 hover:text-teal-900 dark:hover:text-white font-bold ml-2"
                      >
                        &times;
                      </button>
                    </div>
                  )}

                </div>
              )}
            </>
          ) : null}
        </div>

      </div>
    </div>
  );
};
