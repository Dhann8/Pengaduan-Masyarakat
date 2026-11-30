import React from 'react';
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  Wrench,
  AlertCircle
} from 'lucide-react';

export default function OpdAnalyticsPerformance({
  assignments = [],
  counts = { todo: 0, doing: 0, done: 0, emergency: 0, total: 0 },
  departmentName = 'Dinas Terkait',
  departmentCode = 'OPD'
}) {
  const completionRate = counts.total > 0 ? Math.round((counts.done / counts.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Banner KPI Analytics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200/90 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider">Tingkat Ketuntasan</div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{completionRate}%</div>
          <div className="text-[11px] text-gray-400 mt-0.5">{counts.done} dari {counts.total} tugas tuntas</div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200/90 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider">Rata-rata Waktu Tanggap</div>
          <div className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">2.1 Jam</div>
          <div className="text-[11px] text-gray-400 mt-0.5">Standar Pemkab: maks 4 jam</div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200/90 dark:border-gray-800 shadow-2xs">
          <div className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider">Kepatuhan Prosedur & SLA</div>
          <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">98.2%</div>
          <div className="text-[11px] text-gray-400 mt-0.5">Sesuai SOP penanganan teknis</div>
        </div>
      </div>

      {/* Pipeline Funnel Penanganan OPD */}
      <div className="p-6 rounded-3xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800 shadow-2xs space-y-5">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white">
            Funnel Alur Penanganan Tugas {departmentCode}
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Distribusi tahapan siklus laporan masyarakat dari alokasi awal hingga selesai berbukti berita acara
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-500" />
                <span>1. Menunggu Respon / Belum Dikerjakan</span>
              </span>
              <span className="text-gray-800 dark:text-gray-200">{counts.todo} Kasus ({counts.total > 0 ? Math.round((counts.todo / counts.total) * 100) : 0}%)</span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-800 h-3.5 rounded-full overflow-hidden">
              <div 
                className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${counts.total > 0 ? (counts.todo / counts.total) * 100 : 0}%` }} 
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-indigo-500" />
                <span>2. Sedang Dikerjakan Satuan Tugas di Lapangan</span>
              </span>
              <span className="text-gray-800 dark:text-gray-200">{counts.doing} Kasus ({counts.total > 0 ? Math.round((counts.doing / counts.total) * 100) : 0}%)</span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-800 h-3.5 rounded-full overflow-hidden">
              <div 
                className="bg-indigo-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${counts.total > 0 ? (counts.doing / counts.total) * 100 : 0}%` }} 
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>3. Selesai Ditangani (Berita Acara & Bukti Foto)</span>
              </span>
              <span className="text-gray-800 dark:text-gray-200">{counts.done} Kasus ({counts.total > 0 ? Math.round((counts.done / counts.total) * 100) : 0}%)</span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-800 h-3.5 rounded-full overflow-hidden">
              <div 
                className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${counts.total > 0 ? (counts.done / counts.total) * 100 : 0}%` }} 
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
