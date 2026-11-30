import React, { useState } from 'react';
import { X, MapPin, Calendar, Building2, Heart, CheckCircle2, Clock, AlertTriangle, ShieldCheck, Share2, Check, ArrowDown, UserCheck } from 'lucide-react';
import ModalPortal from './ModalPortal';
import { getComplaintTimeline } from '../../utils/timeline';

export default function ComplaintDetailModal({ complaint, onClose, onToggleSupport, isSupported }) {
  const [activeTab, setActiveTab] = useState('detail'); // 'detail' | 'timeline' | 'gallery'
  const [copiedLink, setCopiedLink] = useState(false);

  if (!complaint) return null;

  const isResolved = complaint.status === 'resolved';

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const timelineSteps = getComplaintTimeline(complaint);

  return (
    <ModalPortal isOpen={Boolean(complaint)}>
      <div 
        className="fixed inset-0 z-[9999] bg-slate-950/70 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="relative bg-white dark:bg-gray-900 w-full max-w-2xl rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-gray-800 overflow-hidden flex flex-col max-h-[90vh] sm:max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-gray-800 flex items-center justify-between bg-slate-50/70 dark:bg-gray-800/80">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-200/80 dark:bg-gray-700 text-slate-800 dark:text-gray-200">
              {complaint.ticket_code}
            </span>
            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
              complaint.category?.is_disaster
                ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300'
                : 'bg-teal-100 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300'
            }`}>
              {complaint.category?.name || 'Umum'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="p-2 rounded-xl text-slate-500 dark:text-gray-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-gray-800 transition-colors cursor-pointer"
              title="Salin tautan laporan"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-slate-500 dark:text-gray-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-gray-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 p-6 space-y-6">
          
          {/* Main Title & Status */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                isResolved
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
              }`}>
                {isResolved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                {complaint.status_label}
              </span>

              <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-gray-400">
                <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-gray-500" />
                <span>Tanggal Kejadian: <strong className="text-slate-700 dark:text-gray-300">{complaint.incident_date}</strong></span>
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-snug">
              {complaint.title}
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-gray-400">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                <span className="font-medium text-slate-800 dark:text-gray-200">{complaint.location_name}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>Ditangani oleh: <strong className="text-slate-800 dark:text-gray-200">{complaint.department?.name || 'Dinas Terkait'}</strong></span>
              </div>
            </div>
          </div>

          {/* Before & After Photo Comparison if Resolved */}
          {isResolved && complaint.after_image ? (
            <div className="bg-slate-50 dark:bg-gray-800/60 p-4 rounded-2xl border border-slate-200/80 dark:border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Dokumentasi Hasil Penanganan (Before vs After)
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold bg-emerald-100/70 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                  Pengerjaan Selesai
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative rounded-xl overflow-hidden aspect-video bg-slate-200 dark:bg-gray-700">
                  <img src={complaint.before_image} alt="Sebelum" className="w-full h-full object-cover" />
                  <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-md text-xs font-bold bg-black/70 text-white backdrop-blur-xs">
                    Kondisi Sebelum
                  </span>
                </div>
                <div className="relative rounded-xl overflow-hidden aspect-video bg-slate-200 dark:bg-gray-700">
                  <img src={complaint.after_image} alt="Sesudah" className="w-full h-full object-cover" />
                  <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-700 text-white backdrop-blur-xs">
                    Setelah Diperbaiki ✓
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Single Hero Photo Gallery */
            <div className="rounded-2xl overflow-hidden aspect-video bg-slate-100 dark:bg-gray-800 border border-slate-200 dark:border-gray-700">
              <img
                src={complaint.thumbnail || complaint.before_image || (complaint.attachments && complaint.attachments[0]?.file_path) || 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80'}
                alt={complaint.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80';
                }}
              />
            </div>
          )}

          {/* Description */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-2">
              Uraian Kronologi / Penjelasan Kejadian
            </h4>
            <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-gray-800/60 border border-slate-200/70 dark:border-gray-700 text-sm text-slate-700 dark:text-gray-200 leading-relaxed font-normal">
              {complaint.description}
            </div>
          </div>

          {/* Step Timeline (Riwayat Penanganan) */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-gray-200 flex items-center gap-1.5">
                  <span>Riwayat Penanganan</span>
                </h4>
              </div>
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/60">
                {timelineSteps.length} Tahapan
              </span>
            </div>

            <div className="relative pl-7 space-y-5 before:absolute before:left-3 before:top-2.5 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-teal-500 before:via-teal-300 before:to-slate-200 dark:before:to-gray-700">
              {timelineSteps.map((step, idx) => (
                <div key={idx} className="relative">
                  {/* Stepper Node Icon / Dot */}
                  <div className={`absolute -left-7 top-1 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ring-4 ${
                    step.isFinal && (complaint.status === 'resolved' || step.status.toLowerCase().includes('selesai'))
                      ? 'bg-emerald-600 text-white ring-emerald-100 dark:ring-emerald-950/60'
                      : step.isInitial
                        ? 'bg-teal-600 text-white ring-teal-100 dark:ring-teal-950/60'
                        : 'bg-white dark:bg-gray-800 text-teal-700 dark:text-teal-300 border-2 border-teal-500 ring-teal-50 dark:ring-teal-950/40'
                  }`}>
                    {step.stepNumber}
                  </div>

                  <div className="bg-white dark:bg-gray-850 p-4 rounded-2xl border border-slate-200/80 dark:border-gray-800 shadow-2xs hover:border-teal-200 dark:hover:border-teal-800/60 transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                          step.isInitial
                            ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60'
                            : step.isFinal
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                              : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                        }`}>
                          {step.stageLabel}
                        </span>
                        <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                          {step.status}
                        </h5>
                      </div>

                      {/* Tanggal & Waktu Lengkap */}
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-gray-300 bg-slate-100/80 dark:bg-gray-800 px-2.5 py-1 rounded-lg border border-slate-200/60 dark:border-gray-700">
                        <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span>{step.time}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-teal-700 dark:text-teal-400 font-semibold mt-2">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Pelaksana: <strong className="text-slate-800 dark:text-gray-200">{step.actor}</strong></span>
                    </div>

                    <div className="mt-2 text-xs text-slate-700 dark:text-gray-200 bg-slate-50 dark:bg-gray-800/60 p-3 rounded-xl border border-slate-100 dark:border-gray-700/80 leading-relaxed font-normal">
                      {step.notes}
                    </div>

                    {step.proof_photo && (
                      <div className="mt-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1">
                          Foto Dokumentasi Progres Lapangan:
                        </div>
                        <a href={step.proof_photo} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 dark:border-gray-700 group max-w-sm">
                          <img
                            src={step.proof_photo}
                            alt="Bukti Dokumentasi Lapangan"
                            className="w-full h-36 object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-gray-800 bg-slate-50/80 dark:bg-gray-800/80 flex items-center justify-between">
          <button
            onClick={() => onToggleSupport(complaint.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              isSupported
                ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 shadow-2xs"
                : "bg-white dark:bg-gray-800 text-slate-700 dark:text-gray-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-gray-700"
            }`}
          >
            <Heart className={`w-4 h-4 ${isSupported ? "fill-rose-500 text-rose-500" : ""}`} />
            <span>{complaint.support_count} Warga Mengalami Hal Ini</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-200 dark:bg-gray-700 hover:bg-slate-300 dark:hover:bg-gray-600 text-slate-700 dark:text-gray-200 text-xs font-bold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>

        </div>
      </div>
    </ModalPortal>
  );
}
