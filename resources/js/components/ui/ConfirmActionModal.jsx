import React, { useEffect, useId, useRef } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  Trash2,
  X
} from 'lucide-react';
import ModalPortal from './ModalPortal';

const VARIANT_CONFIG = {
  danger: {
    badge: 'Konfirmasi Tindakan Kritis',
    badgeClass: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/60',
    iconBg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/70',
    topBar: 'from-rose-500 via-rose-600 to-red-600',
    confirmBtn: 'bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500/40 text-white shadow-md shadow-rose-600/20',
    DefaultIcon: Trash2
  },
  warning: {
    badge: 'Konfirmasi Perubahan',
    badgeClass: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60',
    iconBg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/70',
    topBar: 'from-amber-400 via-amber-500 to-orange-500',
    confirmBtn: 'bg-amber-600 hover:bg-amber-700 focus-visible:ring-amber-500/40 text-white shadow-md shadow-amber-600/20',
    DefaultIcon: AlertTriangle
  },
  success: {
    badge: 'Konfirmasi Aksi',
    badgeClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/70',
    topBar: 'from-teal-500 via-emerald-500 to-teal-600',
    confirmBtn: 'bg-teal-600 hover:bg-teal-700 focus-visible:ring-teal-500/40 text-white shadow-md shadow-teal-600/20',
    DefaultIcon: CheckCircle2
  },
  info: {
    badge: 'Konfirmasi Sistem',
    badgeClass: 'bg-sky-50 dark:bg-blue-950/60 text-sky-700 dark:text-blue-300 border-sky-200/80 dark:border-blue-800/60',
    iconBg: 'bg-sky-50 dark:bg-blue-950/60 text-sky-600 dark:text-blue-400 border-sky-200 dark:border-blue-800/70',
    topBar: 'from-sky-500 via-blue-600 to-teal-500',
    confirmBtn: 'bg-slate-900 dark:bg-blue-600 hover:bg-black dark:hover:bg-blue-500 focus-visible:ring-blue-500/40 text-white shadow-md shadow-slate-900/15',
    DefaultIcon: Info
  }
};

/**
 * ConfirmActionModal
 * Popup konfirmasi & informasi terstandar UI/UX untuk seluruh aksi di Panel Admin.
 * Mendukung Light/Dark mode, aksesibilitas keyboard (ESC), klik backdrop, detail konteks,
 * peringatan dampak, dan status loading asinkron.
 */
export default function ConfirmActionModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Konfirmasi Tindakan',
  description = 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
  badgeLabel,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  variant = 'info', // 'danger' | 'warning' | 'success' | 'info'
  icon: CustomIcon = null,
  details = [], // Array of { label: string, value: string, mono?: boolean }
  warningText = null,
  isLoading = false,
  hideCancel = false
}) {
  const titleId = useId();
  const descriptionId = useId();
  const cancelButtonRef = useRef(null);
  const confirmButtonRef = useRef(null);

  const style = VARIANT_CONFIG[variant] || VARIANT_CONFIG.info;
  const IconComponent = CustomIcon || style.DefaultIcon;

  // Tutup dengan tombol Escape (kecuali sedang loading)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoading) {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  // Fokus awal yang aman: tombol Batal untuk aksi destruktif, atau tombol utama untuk mode info
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      if (hideCancel || variant === 'info' || variant === 'success') {
        confirmButtonRef.current?.focus();
      } else {
        cancelButtonRef.current?.focus();
      }
    }, 30);

    return () => clearTimeout(timer);
  }, [isOpen, hideCancel, variant]);

  if (!isOpen) return null;

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !isLoading) {
      onClose?.();
    }
  };

  return (
    <ModalPortal isOpen={isOpen}>
      <div
        onClick={handleBackdropClick}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="fixed inset-0 z-[10000] w-screen h-screen overflow-y-auto bg-slate-950/65 dark:bg-black/80 backdrop-blur-md flex items-center justify-center p-4 modal-backdrop-enter"
      >
        <div className="relative w-full max-w-md bg-white dark:bg-gray-900 border border-slate-200/90 dark:border-gray-800 rounded-3xl shadow-2xl ring-1 ring-black/5 dark:ring-white/5 overflow-hidden my-auto modal-panel-enter">
          {/* Aksen garis tipis warna semantik di bagian atas */}
          <div className={`h-1.5 w-full bg-gradient-to-r ${style.topBar}`} />

          {/* Tombol Tutup Pojok Kanan Atas */}
          <button
            type="button"
            onClick={() => !isLoading && onClose?.()}
            disabled={isLoading}
            aria-label="Tutup popup"
            title="Tutup (Esc)"
            className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 dark:text-gray-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Konten Utama */}
          <div className="p-6 pt-7 space-y-4">
            {/* Ikon & Label Semantik */}
            <div className="flex flex-col items-center text-center gap-3">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center border shadow-xs ${style.iconBg}`}
              >
                <IconComponent className="w-6 h-6" />
              </div>

              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${style.badgeClass}`}
              >
                {badgeLabel || style.badge}
              </span>

              <div className="space-y-1.5 px-1">
                <h3
                  id={titleId}
                  className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug"
                >
                  {title}
                </h3>
                <p
                  id={descriptionId}
                  className="text-xs text-slate-500 dark:text-gray-400 leading-relaxed"
                >
                  {description}
                </p>
              </div>
            </div>

            {/* Ringkasan Konteks Item */}
            {Array.isArray(details) && details.length > 0 && (
              <div className="rounded-2xl bg-slate-50 dark:bg-gray-800/70 border border-slate-200/80 dark:border-gray-700/80 p-3.5 space-y-2">
                {details
                  .filter((item) => item && item.value !== undefined && item.value !== null && item.value !== '')
                  .map((item, idx) => (
                    <div
                      key={`${item.label}-${idx}`}
                      className="flex items-start justify-between gap-3 text-xs"
                    >
                      <span className="text-slate-500 dark:text-gray-400 font-medium shrink-0">
                        {item.label}
                      </span>
                      <span
                        className={`text-right font-bold text-slate-800 dark:text-gray-100 break-words min-w-0 ${
                          item.mono ? 'font-mono' : ''
                        }`}
                      >
                        {item.value}
                      </span>
                    </div>
                  ))}
              </div>
            )}

            {/* Kotak Peringatan Dampak (Opsional) */}
            {warningText && (
              <div
                className={`p-3 rounded-2xl border text-[11px] leading-relaxed flex items-start gap-2.5 ${
                  variant === 'danger'
                    ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200'
                    : 'bg-slate-50 dark:bg-gray-800/70 border-slate-200 dark:border-gray-700 text-slate-600 dark:text-gray-300'
                }`}
              >
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>{warningText}</span>
              </div>
            )}

            {/* Tombol Aksi */}
            <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
              {!hideCancel && (
                <button
                  ref={cancelButtonRef}
                  type="button"
                  disabled={isLoading}
                  onClick={() => onClose?.()}
                  className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-slate-600 dark:text-gray-300 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200/80 dark:hover:bg-gray-700 border border-slate-200/70 dark:border-gray-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/40"
                >
                  {cancelLabel}
                </button>
              )}

              <button
                ref={confirmButtonRef}
                type="button"
                disabled={isLoading}
                onClick={() => onConfirm?.()}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all active:scale-[0.98] cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 ${style.confirmBtn}`}
              >
                {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{confirmLabel}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
