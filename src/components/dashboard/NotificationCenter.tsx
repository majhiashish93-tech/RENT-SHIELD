import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  CreditCard,
  FileText,
  Wrench,
  AlertCircle,
  Loader2,
  RefreshCw,
  CalendarClock,
  Home,
} from 'lucide-react';
import type { NotificationItem, NotificationType } from '../../types';
import {
  fetchUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  subscribeToNotifications,
  runPaymentReminders,
} from '../../services/documentNotificationService';
import { formatDateIN } from '../../services/tenantService';

interface NotificationCenterProps {
  userId: string;
  role: 'tenant' | 'landlord';
  tenancyId?: string | null;
  onNavigateTab: (tab: string) => void;
  onToast?: (msg: string) => void;
}

function resolveTabForNotification(item: NotificationItem, role: 'tenant' | 'landlord'): string {
  if (item.link_tab) {
    if (role === 'landlord' && (item.link_tab === 'ledger' || item.link_tab === 'utility')) {
      return 'roll';
    }
    if (role === 'landlord' && item.link_tab === 'deposit') {
      return 'financials';
    }
    return item.link_tab;
  }

  switch (item.notification_type) {
    case 'rent_due':
    case 'rent_overdue':
    case 'payment_received':
      return role === 'landlord' ? 'roll' : 'ledger';
    case 'utility_due':
    case 'utility_overdue':
      return role === 'landlord' ? 'roll' : 'utility';
    case 'maintenance_update':
      return 'tickets';
    case 'document_uploaded':
      return 'documents';
    case 'tenancy_update':
      return role === 'landlord' ? 'tenants' : 'ledger';
    default:
      return role === 'landlord' ? 'roll' : 'ledger';
  }
}

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'rent_due':
    case 'utility_due':
      return <Clock className="w-4 h-4 text-amber-500" />;
    case 'rent_overdue':
    case 'utility_overdue':
      return <AlertCircle className="w-4 h-4 text-rose-500" />;
    case 'payment_received':
      return <CreditCard className="w-4 h-4 text-emerald-500" />;
    case 'maintenance_update':
      return <Wrench className="w-4 h-4 text-blue-500" />;
    case 'document_uploaded':
      return <FileText className="w-4 h-4 text-teal-500" />;
    case 'tenancy_update':
      return <Home className="w-4 h-4 text-purple-500" />;
    default:
      return <Bell className="w-4 h-4 text-slate-500" />;
  }
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  userId,
  role,
  tenancyId,
  onNavigateTab,
  onToast,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isRunningReminders, setIsRunningReminders] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    const res = await fetchUserNotifications(userId);
    if (res.data) {
      setItems(res.data);
    } else {
      setError(res.error || 'Failed to load notifications.');
    }
    setIsLoading(false);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const t = window.setTimeout(() => {
      void loadNotifications();
    }, 0);
    const unsubscribe = subscribeToNotifications(userId, () => {
      void loadNotifications();
    });
    return () => {
      window.clearTimeout(t);
      unsubscribe();
    };
  }, [userId, loadNotifications]);

  // Close popover when clicking outside
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const unreadCount = items.filter((n) => !n.read_status).length;
  const visibleItems = filter === 'unread' ? items.filter((n) => !n.read_status) : items;

  const handleToggleRead = async (item: NotificationItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const nextRead = !item.read_status;
    const res = await markNotificationRead(item.id, userId, nextRead);
    if (res.success) {
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read_status: nextRead } : n))
      );
    } else {
      setError(res.error || 'Unable to update notification status.');
    }
  };

  const handleOpenItem = async (item: NotificationItem) => {
    if (!item.read_status) {
      await markNotificationRead(item.id, userId, true);
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read_status: true } : n))
      );
    }
    setIsOpen(false);
    onNavigateTab(resolveTabForNotification(item, role));
  };

  const handleMarkAllRead = async () => {
    const res = await markAllNotificationsRead(userId);
    if (res.success) {
      setItems((prev) => prev.map((n) => ({ ...n, read_status: true })));
      onToast?.('All notifications marked as read.');
    } else {
      setError(res.error || 'Unable to mark notifications as read.');
    }
  };

  const handleCheckReminders = async () => {
    setIsRunningReminders(true);
    setError(null);
    setReminderStatus(null);
    const res = await runPaymentReminders(tenancyId || null);
    setIsRunningReminders(false);

    if (res.error || !res.data) {
      setError(res.error || 'Unable to run payment reminder check.');
      return;
    }

    const s = res.data;
    const msg = `Reminder check complete: ${s.created} sent, ${s.skipped_paid} paid skipped, ${s.skipped_duplicate} duplicates prevented${s.failed > 0 ? `, ${s.failed} failed` : ''}.`;
    setReminderStatus(msg);
    onToast?.(msg);
    await loadNotifications();
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const nextOpen = !isOpen;
          setIsOpen(nextOpen);
          if (nextOpen) void loadNotifications();
        }}
        aria-label={`Notifications (${unreadCount} unread)`}
        title="Notifications"
        className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 transition-all border border-slate-200/80 dark:border-navy-700"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-[340px] sm:w-[400px] bg-white dark:bg-navy-900 rounded-2xl shadow-elevated border border-slate-200 dark:border-navy-800 z-50 overflow-hidden animate-fadeIn">
          {/* Header */}
          <div className="p-4 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-navy-850">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                    {unreadCount} unread
                  </span>
                )}
              </h4>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Real-time in-app alerts from your authorized records
              </p>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void loadNotifications()}
                disabled={isLoading}
                title="Refresh notifications"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-navy-750 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="px-2 py-1 rounded-lg text-[10px] font-bold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 inline-flex items-center gap-1 transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter & Reminder Action Bar */}
          <div className="px-4 py-2.5 border-b border-slate-100 dark:border-navy-800 flex items-center justify-between gap-2">
            <div className="flex bg-slate-100 dark:bg-navy-800 p-0.5 rounded-lg text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  filter === 'all'
                    ? 'bg-white dark:bg-navy-900 text-teal-600 dark:text-teal-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                All ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('unread')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  filter === 'unread'
                    ? 'bg-white dark:bg-navy-900 text-teal-600 dark:text-teal-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            <button
              type="button"
              onClick={handleCheckReminders}
              disabled={isRunningReminders}
              className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-navy-900 dark:bg-teal-600 hover:bg-navy-800 dark:hover:bg-teal-500 text-white inline-flex items-center gap-1 transition-colors disabled:opacity-50"
              title="Run deduplicated check for upcoming/overdue rent and utility bills"
            >
              {isRunningReminders ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <CalendarClock className="w-3 h-3" />
              )}
              <span>Check Dues</span>
            </button>
          </div>

          {error && (
            <div className="m-3 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {reminderStatus && (
            <div className="m-3 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
              <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{reminderStatus}</span>
            </div>
          )}

          {/* Notification List */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100 dark:divide-navy-800">
            {isLoading && items.length === 0 ? (
              <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                <Loader2 className="w-5 h-5 animate-spin text-teal-500" />
                <span>Loading notifications...</span>
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="py-10 px-6 text-center text-slate-500 dark:text-slate-400 text-xs">
                <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  {filter === 'unread' ? 'All caught up!' : 'No notifications yet'}
                </p>
                <p className="text-[11px] mt-1">
                  Real alerts for rent dues, utility bills, complaints, documents, and tenancy updates appear here automatically.
                </p>
              </div>
            ) : (
              visibleItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => void handleOpenItem(item)}
                  className={`p-3.5 flex items-start gap-3 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-navy-850 ${
                    !item.read_status ? 'bg-teal-50/40 dark:bg-teal-950/20' : ''
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-navy-800 flex items-center justify-center shrink-0 mt-0.5">
                    {getNotificationIcon(item.notification_type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-xs leading-snug ${
                          !item.read_status
                            ? 'font-bold text-slate-900 dark:text-white'
                            : 'font-semibold text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {item.title}
                      </p>
                      {!item.read_status && (
                        <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {item.message}
                    </p>
                    <div className="flex items-center justify-between mt-1.5 text-[10px] text-slate-400">
                      <span>{formatDateIN(item.created_at)}</span>
                      <button
                        type="button"
                        onClick={(e) => void handleToggleRead(item, e)}
                        className="font-semibold text-teal-600 dark:text-teal-400 hover:underline"
                      >
                        {item.read_status ? 'Mark unread' : 'Mark read'}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
