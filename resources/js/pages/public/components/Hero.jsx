import React, { useState } from 'react';
import { Search, PlusCircle, CheckCircle2, PhoneCall, ArrowRight } from 'lucide-react';

export default function Hero({ 
  onOpenCreateModal,
  onTrackTicket
}) {
  const [ticketInput, setTicketInput] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onTrackTicket?.(ticketInput.trim());
  };

  const handleQuickCode = (code) => {
    setTicketInput(code);
    onTrackTicket?.(code);
  };

  return (
    <section className="relative pt-6 pb-10 sm:pt-10 sm:pb-16 overflow-hidden">
      {/* Subtle ambient light */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[1520px] h-full overflow-hidden -z-10 pointer-events-none opacity-40">
        <div className="absolute -top-24 left-1/4 w-80 h-80 rounded-full bg-teal-100/50 blur-3xl" />
        <div className="absolute top-10 right-1/4 w-80 h-80 rounded-full bg-sky-100/50 blur-3xl" />
      </div>

      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Main Column */}
          <div className="lg:col-span-7 xl:col-span-8">
            {/* Headline */}
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 leading-tight">
              Suarakan Aspirasi, Kawal{' '}
              <span className="bg-gradient-to-r from-teal-700 to-emerald-600 bg-clip-text text-transparent">
                Perbaikan Nyata
              </span>
            </h1>

            {/* Concise Subtitle */}
            <p className="mt-3 text-xs sm:text-sm md:text-base text-slate-600 font-normal leading-relaxed max-w-xl">
              Cek riwayat progres laporan Anda secara transparan atau laporkan masalah infrastruktur dan kedaruratan di lingkungan Anda.
            </p>

            {/* Search Kode Tiket & Riwayat Pelaporan Form */}
            <form 
              onSubmit={handleSubmit}
              className="mt-6 p-2 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center gap-2"
            >
              <div className="relative w-full flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ticketInput}
                  onChange={(e) => setTicketInput(e.target.value)}
                  placeholder="Masukkan nomor tiket (misal: ADU-202610-0012)"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-50/70 sm:bg-transparent rounded-xl text-xs sm:text-sm font-mono uppercase text-slate-800 placeholder-slate-400 placeholder:font-sans focus:outline-none focus:bg-white transition-all"
                />
              </div>

              <div className="w-full sm:w-auto flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  className="flex-1 sm:flex-none px-4 sm:px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Lacak Tiket</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCreateModal}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-teal-600" />
                  <span>Buat Aduan</span>
                </button>
              </div>
            </form>

            {/* Minimalist Trust Counters */}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1.5 text-slate-700 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                1.290+ Masalah Tuntas
              </span>
              <span>•</span>
              <span>Respon Cepat &lt; 4 Jam</span>
              <span className="hidden sm:inline">•</span>
              <span className="hidden sm:inline">Data Pelapor Terlindungi</span>
            </div>

          </div>

          {/* Right Column: Clean Quick Actions Hub (Visible on desktop) */}
          <div className="hidden lg:block lg:col-span-5 xl:col-span-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
              
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Layanan Cepat Warga
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Online 24 Jam
                </span>
              </div>

              {/* Quick Card 1: Create Complaint */}
              <div 
                onClick={onOpenCreateModal}
                className="p-3.5 rounded-xl bg-slate-50 hover:bg-teal-50/50 border border-slate-200/70 hover:border-teal-200 transition-colors cursor-pointer group flex items-center justify-between gap-3"
              >
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-teal-700">
                    Formulir Laporan Baru
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Sertakan bukti foto & lokasi insiden
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>

              {/* Quick Card 2: Emergency 112 */}
              <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">
                      Darurat & Bencana
                    </span>
                    <span className="text-xs font-black text-slate-900">
                      Hotline 112 (Bebas Pulsa)
                    </span>
                  </div>
                </div>
                <a
                  href="tel:112"
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors shrink-0"
                >
                  Hubungi
                </a>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
