import React from 'react';
import {
  Flame,
  AlertTriangle,
  MapPin,
  Clock,
  Play,
  ClipboardCheck,
  Eye,
  CheckCircle2,
  ShieldAlert,
  Phone,
  Building2
} from 'lucide-react';
import { formatDateTime } from '../../utils/timeline';

export default function OpdDisasterCenter({
  assignments = [],
  onSelectComplaint,
  onStartProgress,
  onUpdateProgress,
  departmentName = 'Dinas Terkait'
}) {
  const emergencies = assignments.filter((c) => c.is_emergency);

  return (
    <div className="space-y-6">
      {/* Alert Header Banner - Identik dengan Admin Utama DisasterCenter */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-rose-600 via-rose-500 to-amber-600 text-white shadow-lg shadow-rose-600/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-white/30 tracking-wider">
                Posko Kedaruratan & Bencana OPD
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-1">Siaga Bencana & Tanggap Cepat {departmentName}</h2>
              <p className="text-xs text-rose-100 max-w-xl mt-1">
                Laporan kedaruratan yang didisposisikan oleh Admin Utama wajib diprioritaskan untuk tindakan mitigasi dan penanganan cepat di lapangan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto bg-black/20 p-2 rounded-2xl backdrop-blur-md">
            <div className="text-center px-4 py-1 border-r border-white/20">
              <div className="text-2xl font-black">{emergencies.filter((d) => d.status !== 'resolved').length}</div>
              <div className="text-[10px] uppercase font-bold text-rose-200">Insiden Aktif</div>
            </div>
            <div className="text-center px-4 py-1">
              <div className="text-2xl font-black">{emergencies.filter((d) => d.status === 'resolved').length}</div>
              <div className="text-[10px] uppercase font-bold text-emerald-200">Tertangani</div>
            </div>
          </div>
        </div>
      </div>

      {/* List Kasus Kedaruratan */}
      {emergencies.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-gray-900 rounded-3xl border border-dashed border-gray-200 dark:border-gray-800">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2 opacity-80" />
          <h3 className="text-sm font-bold text-gray-800 dark:text-white">Kondisi Aman / Tidak Ada Bencana Darurat Aktif</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-md mx-auto">
            Saat ini tidak ada laporan siaga 1 darurat yang dialokasikan ke {departmentName}. Sistem terus memantau pelaporan warga secara real-time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {emergencies.map((item) => {
            const isTodo = item.status === 'verified';
            const isDoing = item.status === 'in_progress';
            const isDone = ['resolved', 'closed'].includes(item.status);

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200/80 dark:border-gray-800 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Media with Disaster Banner */}
                  <div className="relative aspect-video w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                    <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-rose-600 text-white shadow-md flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                        SIAGA 1: DARURAT BENCANA
                      </span>
                    </div>

                    <div className="absolute top-3 right-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                        isDone ? 'bg-emerald-500 text-white' : isDoing ? 'bg-amber-500 text-white' : 'bg-rose-500 text-white'
                      }`}>
                        {isDone ? 'Selesai' : isDoing ? 'Sedang Diproses' : 'Belum Mulai'}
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
                    <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/60 p-3 rounded-2xl border border-gray-100 dark:border-gray-700">
                      <div className="flex items-center gap-1.5 font-medium text-gray-800 dark:text-gray-200">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>{item.location_name}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                        <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span>Diterima: {formatDateTime(item.created_at)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="p-5 pt-0 flex items-center justify-end gap-2">
                  <button
                    onClick={() => onSelectComplaint(item)}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Detail Kasus</span>
                  </button>

                  {isTodo && (
                    <button
                      onClick={() => onStartProgress(item)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Mulai Penanganan</span>
                    </button>
                  )}

                  {isDoing && (
                    <button
                      onClick={() => onUpdateProgress(item)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>Update & Tuntaskan</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
