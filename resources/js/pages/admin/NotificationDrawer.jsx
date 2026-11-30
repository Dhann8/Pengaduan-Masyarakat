import React, { useState } from 'react';
import { 
  X, 
  Bell, 
  CheckCheck, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  Star, 
  Trash2, 
  ArrowRight, 
  ShieldAlert, 
  Flame, 
  Wrench, 
  Inbox,
  RefreshCw 
} from 'lucide-react';
import api from '../../services/api';
import ConfirmActionModal from '../../components/ui/ConfirmActionModal';

export default function AdminNotificationDrawer({ 
  isOpen, 
  onClose, 
  notifications, 
  setNotifications, 
  onNavigateTab,
  onSelectComplaintByTicket,
  onRefresh 
}) {
  const [filter, setFilter] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  if (!isOpen) return null;

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const executeConfirm = async () => {
    if (!confirmState?.onConfirm) {
      setConfirmState(null);
      return;
    }
    setIsConfirmLoading(true);
    try {
      await confirmState.onConfirm();
    } finally {
      setIsConfirmLoading(false);
      setConfirmState(null);
    }
  };

  const handleRefresh = async () => {
    if (onRefresh) {
      setIsRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setIsRefreshing(false);
      }
    }
  };

  const handleMarkAllAsRead = () => {
    setConfirmState({
      variant: 'info',
      icon: CheckCheck,
      badgeLabel: 'Konfirmasi Notifikasi',
      title: 'Tandai Semua Sudah Dibaca?',
      description: 'Seluruh notifikasi yang belum dibaca akan ditandai sebagai sudah dibaca.',
      details: [
        { label: 'Belum Dibaca', value: `${unreadCount} Notifikasi` }
      ],
      confirmLabel: 'Ya, Tandai Semua',
      onConfirm: async () => {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        try {
          await api.markAllAdminNotificationsRead();
        } catch (err) {
          console.error('Failed to mark all as read:', err);
        }
      }
    });
  };

  const handleToggleRead = async (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: !n.is_read } : n));
    try {
      await api.toggleAdminNotificationRead(id);
    } catch (err) {
      console.error('Failed to toggle read:', err);
    }
  };

  const handleDeleteNotification = (notif, e) => {
    e.stopPropagation();
    setConfirmState({
      variant: 'danger',
      icon: Trash2,
      badgeLabel: 'Hapus Notifikasi',
      title: 'Hapus Notifikasi Ini?',
      description: 'Notifikasi yang dipilih akan dihapus dari daftar riwayat Anda.',
      details: [
        { label: 'Judul', value: notif.title },
        { label: 'Kategori', value: notif.category || 'Umum' }
      ],
      confirmLabel: 'Ya, Hapus Notifikasi',
      onConfirm: async () => {
        setNotifications(prev => prev.filter(n => n.id !== notif.id));
        try {
          await api.deleteAdminNotification(notif.id);
        } catch (err) {
          console.error('Failed to delete notification:', err);
        }
      }
    });
  };

  const handleClearAll = () => {
    setConfirmState({
      variant: 'danger',
      icon: Trash2,
      badgeLabel: 'Bersihkan Riwayat',
      title: 'Hapus Semua Riwayat Notifikasi?',
      description: 'Seluruh riwayat notifikasi di pusat kendali akan disembunyikan dari daftar aktif menggunakan soft delete.',
      details: [
        { label: 'Total Riwayat', value: `${notifications.length} Notifikasi` }
      ],
      warningText: 'Riwayat notifikasi tidak dihapus permanen dari database (soft delete), namun tidak lagi tampil pada panel notifikasi.',
      confirmLabel: 'Ya, Bersihkan Semua',
      onConfirm: async () => {
        setNotifications([]);
        try {
          await api.clearAllAdminNotifications();
        } catch (err) {
          console.error('Failed to clear notifications:', err);
        }
      }
    });
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'unread') return !n.is_read;
    if (filter === 'emergency') return n.type === 'emergency';
    if (filter === 'sla') return n.type === 'sla' || n.type === 'verify';
    return true;
  });

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'emergency':
        return <Flame className="w-4 h-4 text-rose-600" />;
      case 'verify':
        return <Clock className="w-4 h-4 text-amber-600" />;
      case 'resolved':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'sla':
        return <AlertTriangle className="w-4 h-4 text-orange-600" />;
      case 'review':
        return <Star className="w-4 h-4 text-amber-500 fill-amber-500" />;
      default:
        return <Inbox className="w-4 h-4 text-blue-600" />;
    }
  };

  const getBadgeStyle = (type) => {
    switch (type) {
      case 'emergency':
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-900';
      case 'verify':
        return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-900';
      case 'resolved':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-900';
      case 'sla':
        return 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-400 dark:border-orange-900';
      default:
        return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-900';
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      />

      {/* Drawer Container (Sidebar Kanan) */}
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white dark:bg-gray-900 shadow-2xl border-l border-gray-200 dark:border-gray-800 flex flex-col transform transition-transform animate-in slide-in-from-right duration-200">
          
          {/* Header Drawer */}
          <div className="h-16 sm:h-20 px-4 sm:px-6 border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/90 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-gray-900 dark:text-white">Pusat Notifikasi Web</h3>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.2 rounded-full text-[10px] font-extrabold bg-rose-500 text-white">
                      {unreadCount} Baru
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">Aktivitas pelaporan & respon sistem</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                title="Perbarui notifikasi sekarang"
                className="p-1.5 rounded-lg text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-gray-200/60 dark:hover:bg-gray-800 cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
              </button>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  title="Tandai semua sudah dibaca"
                  className="p-1.5 rounded-lg text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-gray-200/60 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-200/60 dark:hover:bg-gray-800 cursor-pointer transition-colors"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="px-4 py-2.5 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800/80 flex items-center gap-1.5 overflow-x-auto text-xs">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-lg font-semibold shrink-0 cursor-pointer transition-all ${
                filter === 'all' 
                  ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 font-bold' 
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              Semua ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 rounded-lg font-semibold shrink-0 cursor-pointer transition-all ${
                filter === 'unread' 
                  ? 'bg-blue-600 text-white font-bold' 
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              Belum Dibaca ({unreadCount})
            </button>
            <button
              onClick={() => setFilter('emergency')}
              className={`px-3 py-1 rounded-lg font-semibold shrink-0 cursor-pointer transition-all ${
                filter === 'emergency' 
                  ? 'bg-rose-600 text-white font-bold' 
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              Darurat
            </button>
            <button
              onClick={() => setFilter('sla')}
              className={`px-3 py-1 rounded-lg font-semibold shrink-0 cursor-pointer transition-all ${
                filter === 'sla' 
                  ? 'bg-amber-600 text-white font-bold' 
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              Verifikasi / SLA
            </button>
          </div>

          {/* List Notifikasi */}
          <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800/70 p-2">
            {filteredNotifications.length === 0 ? (
              <div className="py-20 text-center text-gray-400 dark:text-gray-500">
                <Bell className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-700 mb-2 stroke-1" />
                <p className="text-xs font-semibold">Tidak ada notifikasi yang sesuai</p>
              </div>
            ) : (
              filteredNotifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => handleToggleRead(notif.id)}
                  className={`p-3 rounded-xl transition-all cursor-pointer relative group flex gap-3 ${
                    notif.is_read 
                      ? 'bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 opacity-80' 
                      : 'bg-blue-50/40 dark:bg-blue-950/20 hover:bg-blue-50/70 dark:hover:bg-blue-950/30 font-medium'
                  }`}
                >
                  {/* Icon Indicator */}
                  <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center shrink-0 border border-gray-200 dark:border-gray-700">
                    {getNotificationIcon(notif.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 pr-6">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`px-2 py-0.2 rounded text-[9px] font-bold border ${getBadgeStyle(notif.type)}`}>
                        {notif.category}
                      </span>
                      <span className="text-[10px] text-gray-400">{notif.time}</span>
                    </div>

                    <h4 className="text-xs font-bold text-gray-900 dark:text-gray-100 line-clamp-1">
                      {notif.title}
                    </h4>

                    <p className="text-[11px] text-gray-600 dark:text-gray-300 line-clamp-2 mt-0.5 leading-relaxed">
                      {notif.message}
                    </p>

                    {/* Action link if available */}
                    {notif.ticket_code && (
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onSelectComplaintByTicket) {
                              onSelectComplaintByTicket(notif.ticket_code);
                            }
                            onClose();
                          }}
                          className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <span>Buka Tiket {notif.ticket_code}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Unread indicator dot & Delete */}
                  <div className="absolute right-3 top-3 flex items-center gap-1.5">
                    {!notif.is_read && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 ring-2 ring-blue-200 dark:ring-blue-900" />
                    )}
                    <button
                      onClick={(e) => handleDeleteNotification(notif, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 transition-opacity cursor-pointer"
                      title="Hapus notifikasi ini"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Drawer */}
          <div className="p-3.5 border-t border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/90 flex items-center justify-between text-xs">
            <span className="text-[11px] text-gray-500 dark:text-gray-400">
              Total {notifications.length} riwayat notifikasi
            </span>
            {notifications.length > 0 && (
              <button
                onClick={handleClearAll}
                className="text-[11px] text-gray-500 hover:text-rose-600 dark:text-gray-400 dark:hover:text-rose-400 font-semibold cursor-pointer"
              >
                Hapus Semua Riwayat
              </button>
            )}
          </div>

        </div>
      </div>

      <ConfirmActionModal
        isOpen={Boolean(confirmState)}
        onClose={() => !isConfirmLoading && setConfirmState(null)}
        onConfirm={executeConfirm}
        isLoading={isConfirmLoading}
        variant={confirmState?.variant || 'info'}
        icon={confirmState?.icon}
        badgeLabel={confirmState?.badgeLabel}
        title={confirmState?.title}
        description={confirmState?.description}
        details={confirmState?.details}
        warningText={confirmState?.warningText}
        confirmLabel={confirmState?.confirmLabel}
      />
    </div>
  );
}
