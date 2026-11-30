import React from 'react';
import { AlertTriangle, Flame, ShieldAlert, PhoneCall, CheckCircle2, MapPin, Building2, ExternalLink } from 'lucide-react';

export default function AdminDisasterCenter({ complaints, onSelectComplaint, onOpenProgressModal }) {
  const disasters = complaints.filter(c => c.category.is_disaster || c.is_emergency);

  return (
    <div className="space-y-6">
      
      {/* Alert Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-rose-600 via-rose-500 to-amber-600 text-white shadow-lg shadow-rose-600/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-white/30 tracking-wider">
                Pusdalops Penanggulangan Bencana
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-1">Posko Siaga Kedaruratan & Bencana Alam</h2>
              <p className="text-xs text-rose-100 max-w-xl mt-1">
                Laporan darurat dengan status Siaga akan otomatis ditayangkan di bilah peringatan (*Alert Banner*) pada halaman utama publik untuk kesiapsiagaan warga.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto bg-black/20 p-2 rounded-2xl backdrop-blur-md">
            <div className="text-center px-4 py-1 border-r border-white/20">
              <div className="text-2xl font-black">{disasters.filter(d => d.status !== 'resolved').length}</div>
              <div className="text-[10px] uppercase font-bold text-rose-200">Insiden Aktif</div>
            </div>
            <div className="text-center px-4 py-1">
              <div className="text-2xl font-black">{disasters.filter(d => d.status === 'resolved').length}</div>
              <div className="text-[10px] uppercase font-bold text-emerald-200">Tertangani</div>
            </div>
          </div>
        </div>
      </div>

      {/* Disasters Feed Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {disasters.map((item) => (
          <div key={item.id} className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              
              {/* Media with Disaster Banner */}
              <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-gray-800">
                <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-rose-600 text-white shadow-md flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
                    {item.is_emergency ? "SIAGA 1: DARURAT" : "WASPADA BENCANA"}
                  </span>
                </div>

                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs">
                    {item.ticket_code}
                  </span>
                  <h3 className="font-bold text-base mt-1 line-clamp-1 text-white">{item.title}</h3>
                </div>
              </div>

              {/* Content Details */}
              <div className="p-5 space-y-3">
                <p className="text-xs text-slate-600 dark:text-gray-300 line-clamp-3 leading-relaxed">
                  {item.description}
                </p>

                <div className="space-y-1.5 text-xs text-slate-600 dark:text-gray-300 bg-slate-50 dark:bg-gray-800/60 p-3 rounded-2xl border border-slate-100 dark:border-gray-700">
                  <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-gray-200">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span>{item.location_name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-teal-800 dark:text-teal-300 font-semibold">
                    <Building2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>Satgas Penanggung Jawab: {item.department?.name || 'BPBD Kab. Sumedang'}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Actions */}
            <div className="px-5 pb-5 pt-0 flex items-center justify-between border-t border-slate-100 dark:border-gray-800 pt-3">
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                item.status === 'resolved' 
                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60' 
                  : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
              }`}>
                {item.status_label}
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenProgressModal(item)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/40 border border-teal-200 dark:border-teal-800/60 transition-colors cursor-pointer"
                >
                  Update Lapangan
                </button>
                <button
                  onClick={() => onSelectComplaint(item)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-slate-900 dark:bg-gray-800 hover:bg-slate-800 dark:hover:bg-gray-700 border border-transparent dark:border-gray-700 transition-colors cursor-pointer"
                >
                  Lihat Kronologi
                </button>
              </div>
            </div>

          </div>
        ))}
      </div>

    </div>
  );
}
