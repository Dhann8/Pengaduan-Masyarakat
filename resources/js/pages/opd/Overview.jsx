import React from 'react';
import {
  Inbox,
  Wrench,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  MapPin,
  Star
} from 'lucide-react';
import { formatDateTime } from '../../utils/timeline';

export default function OpdOverview({
  assignments = [],
  counts = { todo: 0, doing: 0, done: 0, emergency: 0, total: 0 },
  onSelectComplaint,
  onStartProgress,
  onUpdateProgress,
  onNavigateTab,
  departmentName = 'Dinas Terkait',
  departmentCode = 'OPD'
}) {
  // Hitung tingkat penyelesaian tugas dinas
  const completionRate = counts.total > 0 ? Math.round((counts.done / counts.total) * 100) : 0;

  // Hitung rata-rata rating jika ada
  const ratedItems = assignments.filter((c) => c.rating && c.rating.stars);
  const avgRating = ratedItems.length > 0
    ? (ratedItems.reduce((acc, c) => acc + c.rating.stars, 0) / ratedItems.length).toFixed(1)
    : '4.8';

  // 5 Tugas terbaru yang membutuhkan perhatian
  const urgentQueue = assignments
    .filter((c) => ['pending', 'submitted', 'verified', 'in_progress'].includes(c.status))
    .sort((a, b) => (b.is_emergency ? 1 : 0) - (a.is_emergency ? 1 : 0))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Executive Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200/60 dark:border-[#17231c] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
            Pusat Kendali & Infrastruktur {departmentCode}
          </h1>
          <p className="text-xs text-gray-500 dark:text-[#6d8a7a] mt-0.5">
            Real-time monitoring across all task assignments & posko darurat {departmentName}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => onNavigateTab('assignments')}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 bg-white dark:bg-[#0b110e] hover:bg-gray-100 dark:hover:bg-[#121c17] border border-gray-200 dark:border-[#17231c] transition-all cursor-pointer shadow-2xs flex items-center gap-1.5"
          >
            <span>Semua Disposisi ({counts.total})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 1: KPI Stats Grid & Volume Trend Banner */}
      <div className="space-y-4">
        {/* KPI 4 Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div
            onClick={() => onNavigateTab('assignments')}
            className="p-4 rounded-2xl bg-white dark:bg-[#0b110e] border border-gray-200/90 dark:border-[#17231c] hover:border-blue-400 dark:hover:border-[#00e599]/50 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-gray-400 dark:text-[#6d8a7a] uppercase tracking-wider">
                Total Masuk
              </span>
              <Inbox className="w-4 h-4 text-blue-600 dark:text-[#00e599] group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
              {counts.total}
            </div>
            <div className="text-[10px] text-gray-400 dark:text-[#496355] mt-0.5 truncate">
              Dari Admin Utama
            </div>
          </div>

          <div
            onClick={() => onNavigateTab('todo')}
            className="p-4 rounded-2xl bg-white dark:bg-[#0b110e] border border-gray-200/90 dark:border-[#17231c] hover:border-amber-400 dark:hover:border-amber-500/50 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-gray-400 dark:text-[#6d8a7a] uppercase tracking-wider">
                Antrean Todo
              </span>
              <Clock className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
              {counts.todo}
            </div>
            <div className="text-[10px] text-gray-400 dark:text-[#496355] mt-0.5 truncate">
              Menunggu respon
            </div>
          </div>

          <div
            onClick={() => onNavigateTab('doing')}
            className="p-4 rounded-2xl bg-white dark:bg-[#0b110e] border border-gray-200/90 dark:border-[#17231c] hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-gray-400 dark:text-[#6d8a7a] uppercase tracking-wider">
                Sedang Proses
              </span>
              <Wrench className="w-4 h-4 text-indigo-500 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
              {counts.doing}
            </div>
            <div className="text-[10px] text-gray-400 dark:text-[#496355] mt-0.5 truncate">
              Satgas lapangan
            </div>
          </div>

          <div
            onClick={() => onNavigateTab('done')}
            className="p-4 rounded-2xl bg-white dark:bg-[#0b110e] border border-gray-200/90 dark:border-[#17231c] hover:border-emerald-400 dark:hover:border-[#00e599]/50 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-gray-400 dark:text-[#6d8a7a] uppercase tracking-wider">
                Tuntas Berita Acara
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-[#00e599] group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl font-black text-emerald-600 dark:text-[#00e599] mt-1">
              {counts.done}
            </div>
            <div className="text-[10px] text-gray-400 dark:text-[#496355] mt-0.5 truncate">
              Bukti tersimpan
            </div>
          </div>
        </div>

        {/* Volume Trend Preview Box Full Width */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0b110e] border border-gray-200/90 dark:border-[#17231c] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-900 dark:text-white">Alur Masuk Laporan (24h)</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-blue-50 dark:bg-[#0d241a] text-blue-700 dark:text-[#00e599] border border-blue-200 dark:border-[#184732]">
                NORMAL
              </span>
            </div>
            <p className="text-[11px] text-gray-400 dark:text-[#6d8a7a]">
              Statistik ritme penanganan aduan masyarakat dan respon cepat dinas teralokasi
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="text-right">
              <div className="text-base font-bold text-gray-900 dark:text-white">{counts.total} Tiket</div>
              <div className="text-[10px] text-gray-400 dark:text-[#496355]">Beban Kumulatif</div>
            </div>
            <div className="w-px h-8 bg-gray-200 dark:bg-[#17231c]" />
            <div className="text-right">
              <div className="text-base font-bold text-emerald-600 dark:text-[#00e599]">{completionRate}%</div>
              <div className="text-[10px] text-gray-400 dark:text-[#496355]">Penyelesaian</div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Deployment Pipeline & Key Metrics (2-Column Balanced Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* Column 1: Deployment Pipeline (Penugasan Terkini) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0b110e] border border-gray-200/90 dark:border-[#17231c] flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#17231c] pb-3">
            <div>
              <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-mono">
                Pipeline Penugasan Lapangan
              </h3>
              <p className="text-[11px] text-gray-400 dark:text-[#6d8a7a] mt-0.5">
                Aduan terbaru dari Admin Utama
              </p>
            </div>
            <span className="text-[10px] font-mono text-gray-400 dark:text-[#496355]">
              {urgentQueue.length} Aktif
            </span>
          </div>

          <div className="space-y-3 flex-1">
            {urgentQueue.length === 0 ? (
              <div className="text-center py-8 text-xs text-gray-400 dark:text-[#496355]">
                Tidak ada antrean tugas aktif saat ini.
              </div>
            ) : (
              urgentQueue.slice(0, 4).map((item) => {
                const isTodo = item.status === 'verified';
                return (
                  <div
                    key={item.id}
                    onClick={() => onSelectComplaint(item)}
                    className="p-3.5 rounded-xl bg-gray-50/70 dark:bg-[#0e1612] border border-gray-100 dark:border-[#1a2820] hover:border-blue-400 dark:hover:border-[#00e599]/40 transition-all cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${isTodo ? 'bg-amber-400' : 'bg-emerald-500 dark:bg-[#00e599]'}`} />
                        <span className="font-mono text-xs font-bold text-gray-900 dark:text-white truncate">
                          {item.ticket_code}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                        isTodo
                          ? 'bg-amber-100 text-amber-800 dark:bg-[#281a07] dark:text-amber-400 dark:border dark:border-[#452b0c]'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-[#0c1f16] dark:text-[#00e599] dark:border dark:border-[#184732]'
                      }`}>
                        {isTodo ? 'Todo' : 'Sedang Kerja'}
                      </span>
                    </div>

                    <div className="text-xs font-medium text-gray-700 dark:text-[#9cb5a7] line-clamp-1">
                      {item.title}
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-gray-400 dark:text-[#526e60] font-mono">
                      <span className="truncate max-w-[200px]">{item.location_name || 'Sumedang'}</span>
                      <span>{formatDateTime(item.created_at)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <button
            onClick={() => onNavigateTab('assignments')}
            className="w-full py-2.5 rounded-xl text-xs font-bold text-gray-600 dark:text-[#8ea89a] hover:dark:text-[#00e599] bg-gray-50 dark:bg-[#0e1612] hover:bg-gray-100 dark:hover:bg-[#121c17] border border-gray-200/80 dark:border-[#17231c] transition-all cursor-pointer text-center"
          >
            Lihat Semua Pipeline &rarr;
          </button>
        </div>

        {/* Column 2: Key Metrics (Indicators with Progress Bars) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0b110e] border border-gray-200/90 dark:border-[#17231c] flex flex-col justify-between space-y-4">
          <div className="border-b border-gray-100 dark:border-[#17231c] pb-3">
            <h3 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-mono">
              Indikator Kinerja Kunci (KPI)
            </h3>
            <p className="text-[11px] text-gray-400 dark:text-[#6d8a7a] mt-0.5">
              Standar pelayanan & kecepatan respon Pemkab
            </p>
          </div>

          <div className="space-y-4 flex-1">
            {/* Metric 1 */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                <span className="text-gray-600 dark:text-[#8ea89a]">Tingkat Ketuntasan</span>
                <span className="font-bold text-gray-900 dark:text-white">{completionRate}%</span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-[#131f18] h-2 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 dark:bg-[#00e599] h-full rounded-full transition-all duration-500 shadow-sm"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
            </div>

            {/* Metric 2 */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                <span className="text-gray-600 dark:text-[#8ea89a]">Rata-rata Waktu Tanggap</span>
                <span className="font-bold text-emerald-600 dark:text-[#00e599]">2.1 Jam</span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-[#131f18] h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-500 dark:bg-[#00e599] h-full rounded-full" style={{ width: '85%' }} />
              </div>
            </div>

            {/* Metric 3 */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                <span className="text-gray-600 dark:text-[#8ea89a]">Kepatuhan SOP & SLA</span>
                <span className="font-bold text-amber-500">98.2%</span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-[#131f18] h-2 rounded-full overflow-hidden">
                <div className="bg-amber-400 h-full rounded-full" style={{ width: '98%' }} />
              </div>
            </div>

            {/* Metric 4 */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                <span className="text-gray-600 dark:text-[#8ea89a]">Indeks Kepuasan Warga</span>
                <span className="font-bold text-gray-900 dark:text-white flex items-center gap-1">
                  <span>{avgRating}</span>
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 inline" />
                </span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-[#131f18] h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-500 dark:bg-[#00e599] h-full rounded-full" style={{ width: '96%' }} />
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0e1612] border border-gray-100 dark:border-[#17231c] text-[10px] text-gray-400 dark:text-[#496355] font-mono text-center">
            Target SLA Pemkab Sumedang: &gt;85% Ketuntasan
          </div>
        </div>

      </div>
    </div>
  );
}
