import React, { useState, useEffect } from 'react';
import { X, Search, CheckCircle2, Clock, Building2, AlertCircle, ArrowRight, ShieldCheck, Loader2 } from 'lucide-react';
import ModalPortal from './ModalPortal';
import { getComplaintTimeline } from '../../utils/timeline';
import { api } from '../../services/api';

export default function TrackTicketModal({ isOpen, onClose, complaints = [], onSelectComplaint, initialCode = '' }) {
  const [ticketInput, setTicketInput] = useState(initialCode);
  const [searchResult, setSearchResult] = useState(null);
  const [searched, setSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const performSearch = async (code) => {
    const cleanCode = (code || '').trim();
    if (!cleanCode) return;

    setIsLoading(true);
    setSearched(true);

    const localFound = complaints.find(
      (c) => c.ticket_code && c.ticket_code.toLowerCase() === cleanCode.toLowerCase()
    );

    try {
      const res = await api.trackTicket(cleanCode);
      if (res) {
        setSearchResult({
          ...(localFound || {}),
          ...res,
          responses: res.responses || res.timeline || localFound?.responses || []
        });
        setIsLoading(false);
        return;
      }
    } catch {
      // Fallback ke data lokal jika API error / offline
    }

    setSearchResult(localFound || null);
    setIsLoading(false);
  };

  useEffect(() => {
    if (isOpen && initialCode) {
      setTicketInput(initialCode);
      performSearch(initialCode);
    } else if (isOpen && !initialCode) {
      setTicketInput('');
      setSearchResult(null);
      setSearched(false);
    }
  }, [isOpen, initialCode]);

  // Tutup modal ketika tombol Escape ditekan
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        resetAndClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSearch = (e) => {
    e.preventDefault();
    performSearch(ticketInput);
  };

  const resetAndClose = () => {
    setTicketInput('');
    setSearchResult(null);
    setSearched(false);
    onClose();
  };

  const timelineSteps = searchResult ? getComplaintTimeline(searchResult) : [];

  return (
    <ModalPortal isOpen={isOpen}>
      {/* Backdrop overlay di tengah layar */}
      <div 
        className="fixed inset-0 z-[9999] bg-slate-950/70 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
        onClick={(e) => {
          if (e.target === e.currentTarget) resetAndClose();
        }}
      >
        {/* Card Modal Compact, Pas di Tengah Layar, dan Bisa di-Scroll */}
        <div className="relative bg-white dark:bg-gray-900 w-full max-w-[95vw] sm:max-w-lg rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-gray-800 flex flex-col max-h-[88vh] sm:max-h-[85vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          
          {/* Header Tetap di Atas (Sticky) dengan Tombol X yang Selalu Terlihat */}
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-gray-800 flex items-center justify-between bg-white dark:bg-gray-900 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-gray-800 flex items-center justify-center text-slate-700 dark:text-gray-300 shrink-0">
                <Clock className="w-4 h-4 text-slate-600 dark:text-gray-300" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  Riwayat Penanganan
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-gray-400 truncate">
                  {searchResult?.ticket_code ? (
                    <span>Tiket: <strong className="font-mono text-slate-700 dark:text-gray-300">{searchResult.ticket_code}</strong></span>
                  ) : (
                    'Lacak Progres Tiket Pengaduan'
                  )}
                </p>
              </div>
            </div>

            {/* Tombol X untuk Keluar */}
            <button
              onClick={resetAndClose}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-2"
              aria-label="Tutup Riwayat Penanganan"
              title="Tutup (Esc)"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Area Konten Scrollable */}
          <div className="overflow-y-auto flex-1 p-4 sm:p-5 space-y-4">
            
            {/* Form Pencarian Hanya Ditampilkan Jika Belum Ada Hasil Tiket yang Dipilih */}
            {!searchResult && (
              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={ticketInput}
                    onChange={(e) => setTicketInput(e.target.value)}
                    placeholder="Masukkan Nomor Tiket (misal: ADU-202610-0012)"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm font-mono uppercase text-slate-800 dark:text-gray-200 focus:outline-none focus:bg-white dark:focus:bg-gray-800 focus:ring-2 focus:ring-slate-400/30"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs sm:text-sm shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  <span>Cari</span>
                </button>
              </form>
            )}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="py-8 text-center text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-600 dark:text-gray-400" />
                <p className="text-xs">Memuat data penanganan...</p>
              </div>
            )}

            {/* Hasil Riwayat Tiket */}
            {!isLoading && searchResult && (
              <div className="space-y-4">
                
                {/* Header Status Card Compact (Clean Tanpa Warna Mencolok) */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-gray-800/60 border border-slate-200 dark:border-gray-700/80">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-mono text-xs font-bold text-slate-600 dark:text-gray-300">
                      {searchResult.ticket_code}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 dark:bg-gray-700 text-slate-800 dark:text-gray-200 border border-slate-300 dark:border-gray-600">
                      {searchResult.status_label || (searchResult.status === 'resolved' ? 'Selesai' : 'Sedang Diproses')}
                    </span>
                  </div>

                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                    {searchResult.title}
                  </h4>

                  <div className="mt-2 text-[11px] text-slate-600 dark:text-gray-400 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">Ditugaskan: <strong className="text-slate-800 dark:text-gray-200">{searchResult.department?.name || searchResult.department_name || 'Dinas Terkait'}</strong></span>
                  </div>
                </div>

                {/* Linimasa Riwayat Penanganan (Dari Awal Hingga Akhir) */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h5 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                        Riwayat Penanganan (Dari Awal Hingga Akhir)
                      </h5>
                      <p className="text-[10px] sm:text-[11px] text-slate-400 dark:text-gray-500 mt-0.5">
                        Kronologi berurutan beserta tanggal dan waktu lengkap
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-300 border border-slate-200 dark:border-gray-700 shrink-0">
                      {timelineSteps.length} Tahapan
                    </span>
                  </div>

                  <div className="relative pl-6 sm:pl-7 space-y-3.5 before:absolute before:left-2.5 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-gray-700">
                    {timelineSteps.map((step, idx) => (
                      <div key={idx} className="relative">
                        {/* Stepper Node Nomor Tahap */}
                        <div className={`absolute -left-6 sm:-left-7 top-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                          step.isFinal && (searchResult.status === 'resolved' || step.status.toLowerCase().includes('selesai'))
                            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-slate-900'
                            : step.isInitial
                              ? 'bg-slate-800 text-white dark:bg-gray-200 dark:text-gray-900 border-slate-800'
                              : 'bg-white dark:bg-gray-800 text-slate-700 dark:text-gray-300 border-slate-300 dark:border-gray-600'
                        }`}>
                          {step.stepNumber}
                        </div>

                        <div className="bg-white dark:bg-gray-800/80 p-3 sm:p-3.5 rounded-xl border border-slate-200 dark:border-gray-700/80 shadow-2xs">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-gray-700 text-slate-700 dark:text-gray-300 border border-slate-200 dark:border-gray-600">
                                {step.stageLabel}
                              </span>
                              <div className="text-xs font-bold text-slate-900 dark:text-white">{step.status}</div>
                            </div>

                            {/* Tanggal & Waktu Lengkap */}
                            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-gray-300 bg-slate-50 dark:bg-gray-700/50 px-2 py-0.5 rounded-md border border-slate-200/80 dark:border-gray-700">
                              <Clock className="w-3 h-3 text-slate-500 shrink-0" />
                              <span>{step.time}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-gray-400 font-medium mt-1.5">
                            <ShieldCheck className="w-3 h-3 text-slate-500 shrink-0" />
                            <span>Oleh: <strong className="text-slate-800 dark:text-gray-200">{step.actor}</strong></span>
                          </div>

                          <div className="mt-1.5 text-xs text-slate-700 dark:text-gray-200 bg-slate-50/70 dark:bg-gray-900/60 p-2.5 rounded-lg border border-slate-100 dark:border-gray-800 leading-relaxed font-normal">
                            {step.notes}
                          </div>

                          {step.proof_photo && (
                            <div className="mt-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 block mb-1">
                                Dokumentasi Foto Lapangan:
                              </span>
                              <a href={step.proof_photo} target="_blank" rel="noopener noreferrer" className="block max-w-xs overflow-hidden rounded-lg border border-slate-200 dark:border-gray-700">
                                <img
                                  src={step.proof_photo}
                                  alt="Bukti Dokumentasi"
                                  className="w-full h-28 sm:h-32 object-cover hover:scale-105 transition-transform duration-200"
                                  onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80';
                                  }}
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
            )}

            {/* Tampilan Jika Tidak Ditemukan */}
            {!isLoading && searched && !searchResult && (
              <div className="text-center py-6">
                <AlertCircle className="w-9 h-9 text-rose-500 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-slate-800 dark:text-white">Nomor Tiket Tidak Ditemukan</h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-gray-400 max-w-xs mx-auto">
                  Pastikan format nomor tiket benar (contoh: ADU-202610-0012).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearched(false);
                    setTicketInput('');
                  }}
                  className="mt-3 px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Coba Cari Ulang
                </button>
              </div>
            )}

          </div>

          {/* Footer Card Modal */}
          <div className="px-4 sm:px-6 py-3 border-t border-slate-100 dark:border-gray-800 bg-slate-50/70 dark:bg-gray-900/80 flex items-center justify-between gap-2 shrink-0">
            {searchResult ? (
              <button
                type="button"
                onClick={() => {
                  setSearchResult(null);
                  setSearched(false);
                  setTicketInput('');
                }}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
              >
                Lacak Tiket Lain
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              {searchResult && onSelectComplaint && (
                <button
                  type="button"
                  onClick={() => {
                    resetAndClose();
                    onSelectComplaint(searchResult);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-slate-100 dark:hover:bg-gray-700 border border-slate-200 dark:border-gray-700 transition-colors cursor-pointer"
                >
                  <span>Detail Lengkap</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={resetAndClose}
                className="px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>

        </div>
      </div>
    </ModalPortal>
  );
}
