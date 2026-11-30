import React, { useState, useEffect, useCallback } from 'react';
import { 
  Inbox, 
  Clock, 
  Wrench, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowUpRight, 
  Building2, 
  Flame, 
  ShieldCheck, 
  Activity, 
  Globe2, 
  Star, 
  ArrowRight,
  Timer,
  Download
} from 'lucide-react';
import api from '../../services/api';
import ConfirmActionModal from '../../components/ui/ConfirmActionModal';

const EMPTY_PERIOD = {
  label: 'Memuat data periode...',
  comparisonLabel: '',
  yAxisMax: 5,
  metrics: {
    total: 0,
    prevTotal: 0,
    deltaTotal: '0%',
    processing: 0,
    resolved: 0,
    resolveRate: '0%',
    avgHours: '-',
    satisfaction: '-',
    reviewsCount: 0
  },
  chartData: []
};

const ACTIVITY_STYLES = {
  submitted: { icon: Inbox, cls: 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400', label: 'Aduan Masuk' },
  verified: { icon: ShieldCheck, cls: 'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400', label: 'Verifikasi Admin' },
  progress: { icon: Wrench, cls: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400', label: 'Progres OPD' },
  resolved: { icon: CheckCircle2, cls: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400', label: 'Tuntas' },
  rejected: { icon: AlertTriangle, cls: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400', label: 'Ditolak' },
  rating: { icon: Star, cls: 'bg-amber-50 dark:bg-amber-950/60 text-amber-500', label: 'Ulasan Warga' },
  update: { icon: Activity, cls: 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300', label: 'Pembaruan' }
};

const formatRelativeTime = (iso, nowMs) => {
  const t = iso ? new Date(iso).getTime() : NaN;
  if (Number.isNaN(t)) return '-';
  const sec = Math.max(0, Math.floor((nowMs - t) / 1000));
  if (sec < 60) return 'baru saja';
  if (sec < 3600) return `${Math.floor(sec / 60)} menit lalu`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} jam lalu`;
  return `${Math.floor(sec / 86400)} hari lalu`;
};

const formatDuration = (minutes) => {
  const m = Math.abs(minutes);
  const days = Math.floor(m / 1440);
  const hours = Math.floor((m % 1440) / 60);
  const mins = m % 60;
  if (days > 0) return `${days} hari ${hours} jam`;
  if (hours > 0) return `${hours} jam ${mins} menit`;
  return `${mins} menit`;
};

export default function AdminOverview({ 
  complaints = [], 
  onSelectComplaint, 
  onOpenVerifyModal, 
  onOpenProgressModal, 
  departments = [], 
  onSwitchTab 
}) {
  const [timePeriod, setTimePeriod] = useState('monthly');
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [chartViewMode, setChartViewMode] = useState('chart');
  const [overviewData, setOverviewData] = useState(null);
  const [recentTableTab, setRecentTableTab] = useState('queue');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [csvConfirmOpen, setCsvConfirmOpen] = useState(false);

  // Ambil data dari API (filter periode diproses backend) + segarkan berkala tanpa overlay
  const loadOverview = useCallback((periodKey, silent = false) => {
    return api.getAdminOverview({ period: periodKey }, { silent })
      .then((res) => {
        if (res) {
          setOverviewData((prev) => ({
            ...(prev || {}),
            ...res,
            periods: { ...(prev?.periods || {}), ...(res.periods || {}) }
          }));
          setNowMs(Date.now());
        }
      })
      .catch((err) => console.log('Gagal memuat ringkasan eksekutif:', err));
  }, []);

  useEffect(() => {
    let isMounted = true;
    loadOverview(timePeriod, false);
    const interval = setInterval(() => {
      if (isMounted) loadOverview(timePeriod, true);
    }, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [timePeriod, loadOverview]);

  // Perbarui label waktu relatif setiap 30 detik
  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(tick);
  }, []);

  // Status counts aktual dari daftar pengaduan (sinkron dengan polling Dashboard)
  const pendingComplaints = complaints.filter(c => {
    if (c.status === 'verified' || c.status === 'rejected' || c.status === 'in_progress' || c.status === 'resolved') return false;
    return c.status === 'pending' || c.status === 'submitted' || c.status_label?.toLowerCase().includes('menunggu') || c.status_label?.toLowerCase().includes('ditinjau');
  });
  const inProgressComplaints = complaints.filter(c => c.status === 'in_progress');
  const emergencyComplaints = complaints.filter(c => c.is_emergency && c.status !== 'resolved');

  const period = overviewData?.periods?.[timePeriod] || EMPTY_PERIOD;
  const metrics = period.metrics;
  const maxY = Math.max(5, period.yAxisMax);
  const ySteps = [maxY, Math.round(maxY * 0.75), Math.round(maxY * 0.5), Math.round(maxY * 0.25), 0];

  const csatValue = parseFloat(String(metrics.satisfaction).replace(',', '.'));
  const csatBadge = metrics.satisfaction === '-' || Number.isNaN(csatValue)
    ? 'Belum ada ulasan warga'
    : csatValue >= 90
    ? `Target > 90% Terpenuhi (${metrics.reviewsCount} ulasan)`
    : `Di bawah target 90% (${metrics.reviewsCount} ulasan)`;
  const deltaIsNegative = String(metrics.deltaTotal).startsWith('-');

  const slaWatchlist = overviewData?.sla_watchlist || { items: [], overdue_count: 0, warning_count: 0, monitored_count: 0 };
  const activityFeed = overviewData?.activity_feed || [];

  const openComplaintByTicket = (ticketCode, fallbackStatus) => {
    const found = complaints.find((c) => c.ticket_code === ticketCode);
    if (found && onSelectComplaint) {
      onSelectComplaint(found);
    } else if (onSwitchTab) {
      onSwitchTab('complaints', fallbackStatus);
    }
  };

  const handleDownloadCsv = () => {
    const header = ['Titik Waktu', 'Laporan Masuk', 'Sedang Proses', 'Tuntas Selesai', 'Rasio Tuntas (%)', 'Periode Sebelumnya'];
    const rows = period.chartData.map((r) => [
      r.label,
      r.current,
      r.processing,
      r.resolved,
      String(r.rate).replace('%', ''),
      r.prev
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tren-laporan-${timePeriod}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setCsvConfirmOpen(false);
  };

  return (
    <div className="space-y-5">
      
      {/* 1. FILTER WAKTU ANALITIK GLOBAL */}
      <div className="bg-white dark:bg-gray-900 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Periode Data:</span>
          <span className="text-xs font-extrabold text-gray-900 dark:text-white">{period.label}</span>
        </div>

        {/* Filter Switcher */}
        <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-0.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs">
          <button
            onClick={() => { setTimePeriod('weekly'); setHoveredIndex(null); }}
            className={`px-3 py-1.5 rounded-md font-semibold transition-all cursor-pointer ${
              timePeriod === 'weekly' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-2xs font-bold' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Mingguan
          </button>
          <button
            onClick={() => { setTimePeriod('monthly'); setHoveredIndex(null); }}
            className={`px-3 py-1.5 rounded-md font-semibold transition-all cursor-pointer ${
              timePeriod === 'monthly' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-2xs font-bold' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Bulanan
          </button>
          <button
            onClick={() => { setTimePeriod('yearly'); setHoveredIndex(null); }}
            className={`px-3 py-1.5 rounded-md font-semibold transition-all cursor-pointer ${
              timePeriod === 'yearly' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-2xs font-bold' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Tahunan
          </button>
        </div>
      </div>

      {/* 2. DELAPAN KARTU KPI DATA PANTAUAN (4 ATAS, 4 BAWAH) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* BARIS 1: 4 KARTU ATAS */}
        {/* 1. Total Masuk */}
        <div 
          onClick={() => onSwitchTab('complaints', 'all')}
          title="Klik untuk melihat seluruh Data Pengaduan"
          className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/90 dark:border-gray-800 hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider">Total Masuk</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Inbox className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{metrics.total.toLocaleString('id-ID')}</div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md mt-1.5">
              {deltaIsNegative ? '▼' : '▲'} {metrics.deltaTotal} {period.comparisonLabel}
            </div>
          </div>
        </div>

        {/* 2. Antrean Verifikasi (Clickable ke Halaman Antrean Verifikasi) */}
        <div 
          onClick={() => onSwitchTab('verification_queue')}
          className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 hover:border-amber-400 dark:hover:border-amber-600 hover:shadow-md transition-all flex flex-col justify-between cursor-pointer group relative overflow-hidden"
          title="Klik untuk membuka Halaman Antrean Verifikasi"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              Perlu Verifikasi
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400 tracking-tight flex items-baseline justify-between">
              <span>{pendingComplaints.length}</span>
            </div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-950/60 px-2 py-0.5 rounded-md mt-1.5">
              Menunggu Validasi Admin
            </div>
          </div>
        </div>

        {/* 3. Dalam Pengerjaan */}
        <div 
          onClick={() => onSwitchTab('complaints', 'in_progress')}
          title="Klik untuk melihat pengaduan berstatus Sedang Proses"
          className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/90 dark:border-gray-800 hover:border-indigo-300 dark:hover:border-indigo-600 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider">Sedang Proses</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400 tracking-tight">{inProgressComplaints.length}</div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md mt-1.5">
              Petugas Lapangan Aktif
            </div>
          </div>
        </div>

        {/* 4. Tuntas Selesai */}
        <div 
          onClick={() => onSwitchTab('complaints', 'resolved')}
          title="Klik untuk melihat pengaduan berstatus Tuntas"
          className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/90 dark:border-gray-800 hover:border-emerald-300 dark:hover:border-emerald-600 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider">Tuntas Selesai</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 tracking-tight">{metrics.resolved.toLocaleString('id-ID')}</div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md mt-1.5">
              Rasio {metrics.resolveRate} Tuntas
            </div>
          </div>
        </div>

        {/* BARIS 2: 4 KARTU BAWAH */}
        {/* 5. Siaga Bencana Darurat (Clickable ke Pusat Bencana) */}
        <div 
          onClick={() => onSwitchTab('disasters')}
          className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-rose-200/90 dark:border-rose-900/50 hover:border-rose-400 dark:hover:border-rose-600 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
          title="Klik untuk membuka Pusat Komando Tanggap Bencana"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-rose-600" />
              Siaga Bencana
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400 tracking-tight">{emergencyComplaints.length}</div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded-md mt-1.5">
              Level Siaga 1 BPBD
            </div>
          </div>
        </div>

        {/* 6. Kecepatan SLA */}
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/90 dark:border-gray-800 hover:border-teal-300 dark:hover:border-teal-600 hover:shadow-sm transition-all flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider">Kecepatan SLA</span>
            <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Timer className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{metrics.avgHours}</div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-md mt-1.5">
              Rata-rata hingga tuntas
            </div>
          </div>
        </div>

        {/* 7. Indeks CSAT */}
        <div 
          onClick={() => onSwitchTab('analytics_csat')}
          className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/90 dark:border-gray-800 hover:border-amber-300 dark:hover:border-amber-600 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
          title="Klik untuk membuka Analitik Kepuasan CSAT"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider">Indeks CSAT</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-500 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Star className="w-4 h-4 fill-amber-500" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400 tracking-tight">{metrics.satisfaction}</div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 dark:text-gray-300 bg-slate-100 dark:bg-gray-800 px-2 py-0.5 rounded-md mt-1.5">
              {csatBadge}
            </div>
          </div>
        </div>

        {/* 8. Instansi OPD Terhubung */}
        <div 
          onClick={() => onSwitchTab('departments')}
          className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/90 dark:border-gray-800 hover:border-purple-300 dark:hover:border-purple-600 hover:shadow-sm transition-all flex flex-col justify-between cursor-pointer group"
          title="Klik untuk membuka Master Data Dinas & OPD"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider">Instansi OPD</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5">
            <div className="text-2xl font-black text-purple-700 dark:text-purple-400 tracking-tight">{overviewData?.summary?.departments_count ?? departments.length} Instansi</div>
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-md mt-1.5">
              Siaga Lintas Wilayah
            </div>
          </div>
        </div>

      </div>

      {/* 3. SHORTCUT PINTAS KE ANALITIK SPESIFIK */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <button
          onClick={() => onSwitchTab('analytics_trends')}
          className="p-3.5 rounded-2xl bg-white dark:bg-gray-900 border border-slate-200/90 dark:border-gray-800 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-sm text-left transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 dark:text-gray-600 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all" />
          </div>
          <div className="mt-2.5">
            <div className="text-xs font-bold text-slate-800 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">Pipeline & SLA</div>
            <div className="text-[11px] text-slate-400 dark:text-gray-500 mt-0.5">Funnel alur tiket & batas durasi</div>
          </div>
        </button>

        <button
          onClick={() => onSwitchTab('analytics_regions')}
          className="p-3.5 rounded-2xl bg-white dark:bg-gray-900 border border-slate-200/90 dark:border-gray-800 hover:border-emerald-400 dark:hover:border-emerald-600 hover:shadow-sm text-left transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Globe2 className="w-4 h-4" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 dark:text-gray-600 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
          </div>
          <div className="mt-2.5">
            <div className="text-xs font-bold text-slate-800 dark:text-gray-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">Sebaran Wilayah</div>
            <div className="text-[11px] text-slate-400 dark:text-gray-500 mt-0.5">26 kecamatan Kab. Sumedang</div>
          </div>
        </button>

        <button
          onClick={() => onSwitchTab('analytics_opd')}
          className="p-3.5 rounded-2xl bg-white dark:bg-gray-900 border border-slate-200/90 dark:border-gray-800 hover:border-indigo-400 dark:hover:border-indigo-600 hover:shadow-sm text-left transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 dark:text-gray-600 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
          </div>
          <div className="mt-2.5">
            <div className="text-xs font-bold text-slate-800 dark:text-gray-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">Kinerja OPD</div>
            <div className="text-[11px] text-slate-400 dark:text-gray-500 mt-0.5">Beban kasus & kecepatan instansi</div>
          </div>
        </button>

        <button
          onClick={() => onSwitchTab('analytics_csat')}
          className="p-3.5 rounded-2xl bg-white dark:bg-gray-900 border border-slate-200/90 dark:border-gray-800 hover:border-amber-400 dark:hover:border-amber-600 hover:shadow-sm text-left transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-500 flex items-center justify-center">
              <Star className="w-4 h-4 fill-amber-500" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 dark:text-gray-600 group-hover:text-amber-600 dark:group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
          </div>
          <div className="mt-2.5">
            <div className="text-xs font-bold text-slate-800 dark:text-gray-100 group-hover:text-amber-600 dark:group-hover:text-amber-400">Kategori & CSAT</div>
            <div className="text-[11px] text-slate-400 dark:text-gray-500 mt-0.5">Donut kategori & rating warga</div>
          </div>
        </button>
      </div>

      {/* 4. GRAFIK UTAMA: 1 GARIS GELOMBANG SOLID & BERSIH (MINIMALIST SPLINE) */}
      <div className="bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
        
        {/* Header Grafik: Ringkas & Luas */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Grafik Gelombang Tren Laporan
            </h3>
            <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">
              {period.label} &bull; Volume aduan masuk per titik waktu
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Indikator 1 Garis Solid */}
            <div className="flex items-center gap-2 text-xs">
              <span className="w-3.5 h-1 rounded-full bg-blue-600 dark:bg-blue-500"></span>
              <span className="text-gray-700 dark:text-gray-300 font-semibold">Total Laporan Masuk</span>
            </div>

            {/* Switch Mode: Gelombang vs Tabel */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-0.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs">
              <button
                onClick={() => setChartViewMode('chart')}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer transition-all ${
                  chartViewMode === 'chart' 
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-2xs font-bold' 
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                Gelombang
              </button>
              <button
                onClick={() => setChartViewMode('table')}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer transition-all ${
                  chartViewMode === 'table' 
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-2xs font-bold' 
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                Tabel Rinci
              </button>
            </div>
          </div>
        </div>

        {chartViewMode === 'chart' ? (
          <div className="mt-6 overflow-x-auto pb-2">
            <div className="min-w-[680px] md:min-w-full">
              
              {/* KODE PEMBUATAN 1 GARIS GELOMBANG SOLID TANPA GRADASI */}
              {(() => {
                const chartW = 860;
                const chartH = 260;
                const padL = 50;
                const padR = 40;
                const padT = 35;
                const padB = 40;
                const plotW = chartW - padL - padR;
                const plotH = chartH - padT - padB;
                const n = period.chartData.length;

                // Titik koordinat kurva 1 garis solid
                const points = period.chartData.map((d, i) => ({
                  x: padL + (i / Math.max(n - 1, 1)) * plotW,
                  y: padT + plotH - (d.current / maxY) * plotH,
                  data: d,
                  index: i
                }));

                // Fungsi Kurva Gelombang Halus Alami (Spline Tunggal)
                const createSmoothWave = (pts, tension = 0.24) => {
                  if (!pts || pts.length === 0) return '';
                  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;

                  let path = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;

                  for (let i = 0; i < pts.length - 1; i++) {
                    const p1 = pts[i];
                    const p2 = pts[i + 1];
                    const p0 = i > 0 ? pts[i - 1] : { x: p1.x - (p2.x - p1.x), y: p1.y };
                    const p3 = i < pts.length - 2 ? pts[i + 2] : { x: p2.x + (p2.x - p1.x), y: p2.y };

                    const cp1x = p1.x + (p2.x - p0.x) * tension;
                    const cp1y = p1.y + (p2.y - p0.y) * tension;
                    const cp2x = p2.x - (p3.x - p1.x) * tension;
                    const cp2y = p2.y - (p3.y - p1.y) * tension;

                    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
                  }
                  return path;
                };

                const wavePath = createSmoothWave(points, 0.24);
                const activeItem = hoveredIndex !== null ? period.chartData[hoveredIndex] : null;
                const activePt = hoveredIndex !== null ? points[hoveredIndex] : null;

                return (
                  <div className="relative">
                    
                    {/* Tooltip Ringkas & Bersih */}
                    {hoveredIndex !== null && activeItem && activePt && (
                      <div 
                        className="absolute z-30 bg-gray-900/95 dark:bg-gray-800/95 border border-transparent dark:border-gray-700 text-white px-3 py-1.5 rounded-lg shadow-xl text-xs pointer-events-none whitespace-nowrap transition-all duration-75 flex items-center gap-2.5"
                        style={{
                          left: `${Math.min(Math.max((activePt.x / chartW) * 100, 8), 92)}%`,
                          top: `${(activePt.y / chartH) * 100}%`,
                          transform: 'translate(-50%, -130%)'
                        }}
                      >
                        <span className="font-semibold text-gray-300">{activeItem.label}:</span>
                        <span className="font-black text-white">{activeItem.current.toLocaleString('id-ID')} Laporan</span>
                        <span className="text-[11px] text-emerald-400 font-bold border-l border-gray-700 pl-2">
                          {activeItem.rate} Selesai
                        </span>
                      </div>
                    )}

                    {/* SVG CANVAS: 1 GARIS SOLID, TANPA GRADASI, LUAS & LAPANG */}
                    <svg 
                      viewBox={`0 0 ${chartW} ${chartH}`} 
                      className="w-full h-80 overflow-visible select-none"
                    >
                      {/* Garis Grid Horizontal Skala Y */}
                      {ySteps.map((v, i) => {
                        const y = padT + (i / (ySteps.length - 1)) * plotH;
                        return (
                          <g key={i}>
                            <line 
                              x1={padL} 
                              y1={y} 
                              x2={chartW - padR} 
                              y2={y} 
                              strokeDasharray="4 4" 
                              strokeWidth="1.2" 
                              className="stroke-slate-100 dark:stroke-gray-800/80"
                            />
                            <text 
                              x={padL - 12} 
                              y={y + 4} 
                              textAnchor="end" 
                              className="text-[11px] fill-gray-400 dark:fill-gray-500 font-mono font-medium"
                            >
                              {v.toLocaleString('id-ID')}
                            </text>
                          </g>
                        );
                      })}

                      {/* Garis Vertikal Penunjuk Titik Aktif saat Hover */}
                      {hoveredIndex !== null && activePt && (
                        <line 
                          x1={activePt.x} 
                          y1={padT} 
                          x2={activePt.x} 
                          y2={padT + plotH} 
                          strokeDasharray="3 3" 
                          strokeWidth="1.5" 
                          className="stroke-slate-300 dark:stroke-gray-600"
                        />
                      )}

                      {/* SATU GARIS GELOMBANG SOLID */}
                      <path 
                        d={wavePath} 
                        fill="none" 
                        stroke="#2563eb" 
                        strokeWidth="3.2" 
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="dark:stroke-blue-500"
                      />

                      {/* TITIK-TITIK SIMPUL GELOMBANG */}
                      {points.map((pt, i) => {
                        const isHover = hoveredIndex === i;

                        return (
                          <g 
                            key={`node-${i}`}
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredIndex(i)}
                            onMouseLeave={() => setHoveredIndex(null)}
                          >
                            {/* Area Interaktif Tangkapan Kursor */}
                            <rect 
                              x={pt.x - (plotW / n) / 2} 
                              y={padT - 15} 
                              width={plotW / n} 
                              height={plotH + padB + 15} 
                              fill="transparent" 
                            />

                            {/* Titik Simpul Solid Biru */}
                            <circle 
                              cx={pt.x} 
                              cy={pt.y} 
                              r={isHover ? '6' : '3.5'} 
                              className={`transition-all duration-150 ${
                                isHover 
                                  ? 'fill-blue-600 dark:fill-blue-400 stroke-white dark:stroke-gray-900 stroke-2 shadow-lg' 
                                  : 'fill-white dark:fill-gray-900 stroke-blue-600 dark:stroke-blue-400 stroke-2'
                              }`} 
                            />

                            {/* Label Sumbu X yang Bersih & Renggang */}
                            <text
                              x={pt.x}
                              y={chartH - 12}
                              textAnchor="middle"
                              className={`text-[11px] select-none transition-all duration-150 ${
                                isHover 
                                  ? 'fill-gray-950 dark:fill-white font-bold text-[12px]' 
                                  : 'fill-gray-500 dark:fill-gray-400 font-medium'
                              }`}
                            >
                              {pt.data.shortLabel || pt.data.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>

                  </div>
                );
              })()}

            </div>
          </div>
        ) : (
          /* TABEL DATA RINCI JIKA MEMILIH MODE TABEL */
          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                Rekap {period.chartData.length} titik waktu • Total {metrics.total.toLocaleString('id-ID')} masuk, {metrics.resolved.toLocaleString('id-ID')} tuntas ({metrics.resolveRate})
              </span>
              <button
                type="button"
                onClick={() => setCsvConfirmOpen(true)}
                disabled={period.chartData.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh CSV / Excel</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="py-2.5 px-3">Titik Waktu</th>
                    <th className="py-2.5 px-3">Masuk</th>
                    <th className="py-2.5 px-3">Proses</th>
                    <th className="py-2.5 px-3">Tuntas</th>
                    <th className="py-2.5 px-3">Rasio %</th>
                    <th className="py-2.5 px-3">{period.comparisonLabel || 'Periode Sebelumnya'}</th>
                    <th className="py-2.5 px-3">Selisih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {period.chartData.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50">
                      <td className="py-2.5 px-3 font-bold text-gray-900 dark:text-white">{item.label}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-gray-200">{item.current.toLocaleString('id-ID')}</td>
                      <td className="py-2.5 px-3 font-semibold text-indigo-700 dark:text-indigo-400">{item.processing.toLocaleString('id-ID')}</td>
                      <td className="py-2.5 px-3 font-semibold text-emerald-700 dark:text-emerald-400">{item.resolved.toLocaleString('id-ID')}</td>
                      <td className="py-2.5 px-3 font-bold text-emerald-700 dark:text-emerald-400">{item.rate}</td>
                      <td className="py-2.5 px-3 text-gray-500 dark:text-gray-400">{item.prev.toLocaleString('id-ID')}</td>
                      <td className="py-2.5 px-3 font-bold text-blue-700 dark:text-blue-400">
                        {item.current >= item.prev ? `+${(item.current - item.prev).toLocaleString('id-ID')}` : `${(item.current - item.prev).toLocaleString('id-ID')}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* 5. ANTREAN VERIFIKASI TERKINI */}
      <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800 mb-3 gap-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              {recentTableTab === 'queue' ? 'Antrean Perlu Verifikasi' : 'Aktivitas Laporan Terkini'}
            </h3>
            <span className="text-xs text-gray-400 dark:text-gray-400">
              {recentTableTab === 'queue' 
                ? 'Laporan baru yang menunggu validasi admin dan disposisi dinas'
                : 'Daftar pengaduan terbaru lintas seluruh tahapan penanganan'}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Tab Filter Switcher */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-0.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs">
              <button
                onClick={() => setRecentTableTab('queue')}
                className={`px-3 py-1.5 rounded-md font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  recentTableTab === 'queue'
                    ? 'bg-white dark:bg-gray-700 text-amber-700 dark:text-amber-300 shadow-2xs'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                <span>Antrean ({pendingComplaints.length})</span>
              </button>
              <button
                onClick={() => setRecentTableTab('all')}
                className={`px-3 py-1.5 rounded-md font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  recentTableTab === 'all'
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-2xs'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <span>Semua Data ({complaints.length})</span>
              </button>
            </div>

            <button
              onClick={() => onSwitchTab(recentTableTab === 'queue' ? 'verification_queue' : 'complaints')}
              className="text-xs font-semibold text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer flex items-center gap-1 transition-colors"
            >
              <span>Kelola Selengkapnya</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Isi Tabel */}
        {recentTableTab === 'queue' && pendingComplaints.length === 0 ? (
          <div className="py-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3 border border-emerald-200 dark:border-emerald-800/60">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-gray-900 dark:text-white">Antrean Verifikasi Bersih (0 Laporan)</h4>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-sm mx-auto">
              Semua laporan masuk telah divalidasi dan didisposisikan ke dinas terkait.
            </p>
            <button
              onClick={() => setRecentTableTab('all')}
              className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <span>Lihat Laporan Terkini yang Sedang Berjalan ({complaints.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 uppercase text-[10px] font-bold border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="py-2.5 px-3">No. Tiket</th>
                  <th className="py-2.5 px-3">Judul Aduan & Lokasi</th>
                  <th className="py-2.5 px-3">Kategori</th>
                  <th className="py-2.5 px-3">Dinas Terkait</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {(recentTableTab === 'queue' ? pendingComplaints : complaints).slice(0, 5).map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/80 dark:hover:bg-gray-800/50">
                    <td className="py-3 px-3 font-mono font-bold text-gray-900 dark:text-white whitespace-nowrap">
                      {item.ticket_code}
                      {item.is_emergency && (
                        <span className="ml-1.5 px-1 py-0.2 rounded text-[9px] font-bold bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300">
                          DARURAT
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 max-w-xs">
                      <div 
                        onClick={() => onSelectComplaint(item)}
                        className="font-bold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer line-clamp-1"
                      >
                        {item.title}
                      </div>
                      <div className="text-[11px] text-gray-400 dark:text-gray-400 line-clamp-1 mt-0.5">
                        {item.location_name}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                      {item.category?.name || 'Umum'}
                    </td>
                    <td className="py-3 px-3 text-gray-700 dark:text-gray-300 whitespace-nowrap font-medium">
                      {item.department?.name || 'Belum Disposisi'}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        item.status === 'resolved' 
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60' 
                          : item.status === 'in_progress' 
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60' 
                          : item.status === 'verified'
                          ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/60'
                          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                      }`}>
                        {item.status_label || item.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.status === 'pending' || item.status === 'submitted' ? (
                          <button
                            onClick={() => onOpenVerifyModal(item)}
                            className="px-2.5 py-1 rounded text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-300 dark:border-amber-700 cursor-pointer transition-colors"
                          >
                            Verifikasi
                          </button>
                        ) : (
                          <button
                            onClick={() => onOpenProgressModal(item)}
                            className="px-2.5 py-1 rounded text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800/60 cursor-pointer transition-colors"
                          >
                            Progres
                          </button>
                        )}
                        <button
                          onClick={() => onSelectComplaint(item)}
                          className="px-2.5 py-1 rounded text-xs font-semibold text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-700 cursor-pointer transition-colors"
                        >
                          Detail
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 6. SLA WATCHLIST & AKTIVITAS TERKINI */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Kolom Kiri: Peringatan Batas SLA */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs flex flex-col">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800 mb-3">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <Timer className="w-4 h-4 text-amber-500" />
                Peringatan Batas SLA
              </h3>
              <span className="text-xs text-gray-400 dark:text-gray-400">
                {slaWatchlist.monitored_count} tiket Sedang Proses dipantau
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {slaWatchlist.overdue_count > 0 && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
                  {slaWatchlist.overdue_count} Terlambat
                </span>
              )}
              {slaWatchlist.warning_count > 0 && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                  {slaWatchlist.warning_count} Hampir Habis
                </span>
              )}
            </div>
          </div>

          {slaWatchlist.items.length === 0 ? (
            <div className="flex-1 py-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3 border border-emerald-200 dark:border-emerald-800/60">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-emerald-700 dark:text-emerald-400">Semua Penanganan OPD Sesuai Target SLA</h4>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-xs mx-auto">
                Tidak ada tiket Sedang Proses yang terlambat atau mendekati batas waktu penanganan.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {slaWatchlist.items.map((item) => {
                const overdue = item.level === 'overdue';
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => openComplaintByTicket(item.ticket_code, 'in_progress')}
                      className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer hover:shadow-sm ${
                        overdue
                          ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 hover:border-rose-400'
                          : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 hover:border-amber-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                          {item.ticket_code}
                          {item.is_emergency && (
                            <span className="px-1 rounded text-[9px] font-bold bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300">DARURAT</span>
                          )}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black whitespace-nowrap ${
                          overdue
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                        }`}>
                          {overdue ? `Terlambat ${formatDuration(item.remaining_minutes)}` : `Sisa ${formatDuration(item.remaining_minutes)}`}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-gray-900 dark:text-white mt-1 line-clamp-1">{item.title}</div>
                      <div className="flex items-center justify-between gap-2 mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                        <span className="flex items-center gap-1 min-w-0">
                          <Building2 className="w-3 h-3 shrink-0 text-indigo-500" />
                          <span className="truncate">{item.department_name}</span>
                        </span>
                        <span className="shrink-0">Target SLA {item.sla_hours} jam</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Kolom Kanan: Aktivitas Terkini (Live Audit Log) */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xs flex flex-col">
          <div className="pb-3 border-b border-gray-100 dark:border-gray-800 mb-3">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-blue-500" />
              Aktivitas Terkini
              <span className="relative flex h-2 w-2 ml-1">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
            </h3>
            <span className="text-xs text-gray-400 dark:text-gray-400">
              Jejak audit verifikasi, progres OPD, dan ulasan warga (diperbarui otomatis)
            </span>
          </div>

          {activityFeed.length === 0 ? (
            <div className="flex-1 py-8 text-center">
              <Clock className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
              <p className="text-xs text-gray-400 dark:text-gray-500">Belum ada aktivitas tercatat.</p>
            </div>
          ) : (
            <ol className="relative space-y-4 before:absolute before:left-4 before:top-2 before:bottom-2 before:w-px before:bg-gray-200 dark:before:bg-gray-800">
              {activityFeed.map((act) => {
                const style = ACTIVITY_STYLES[act.type] || ACTIVITY_STYLES.update;
                const Icon = style.icon;
                return (
                  <li key={act.id} className="relative flex items-start gap-3">
                    <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ring-4 ring-white dark:ring-gray-900 ${style.cls}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-black uppercase tracking-wide text-gray-500 dark:text-gray-400">{style.label}</span>
                        <span className="text-[11px] text-gray-400 dark:text-gray-500 whitespace-nowrap">{formatRelativeTime(act.created_at, nowMs)}</span>
                      </div>
                      <p className="text-xs text-gray-700 dark:text-gray-300 line-clamp-2 mt-0.5">
                        <strong className="text-gray-900 dark:text-white">{act.actor}</strong>
                        {act.type === 'rating' && act.stars ? ` memberi ${'★'.repeat(act.stars)}: ` : ' — '}
                        {act.message}
                      </p>
                      {act.ticket_code && (
                        <button
                          type="button"
                          onClick={() => openComplaintByTicket(act.ticket_code, 'all')}
                          className="mt-1 text-[11px] font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          {act.ticket_code}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>

      {/* Popup Konfirmasi Unduh CSV */}
      <ConfirmActionModal
        isOpen={csvConfirmOpen}
        onClose={() => setCsvConfirmOpen(false)}
        onConfirm={handleDownloadCsv}
        variant="info"
        icon={Download}
        badgeLabel="Ekspor Data"
        title="Unduh Rekap Tren Laporan?"
        description="Rekap per titik waktu akan diunduh sebagai file CSV yang dapat langsung dibuka di Microsoft Excel."
        details={[
          { label: 'Periode', value: period.label },
          { label: 'Jumlah Baris', value: `${period.chartData.length} titik waktu` }
        ]}
        confirmLabel="Ya, Unduh CSV"
      />

    </div>
  );
}
