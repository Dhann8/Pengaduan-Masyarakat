import React, { useMemo } from 'react';
import {
  Search,
  Sun,
  Moon,
  RefreshCw,
  PanelLeft,
  PanelLeftClose,
  Building2,
  Calendar
} from 'lucide-react';

const TAB_TITLES = {
  overview: { title: 'Ringkasan Eksekutif OPD', sub: 'Monitoring KPI utama dan waktu respon tindak lanjut dinas' },
  assignments: { title: 'Manajemen Penugasan Lapangan', sub: 'Daftar aduan resmi yang disalurkan dari Admin Utama' },
  analytics: { title: 'Analisis Kinerja & SLA Dinas', sub: 'Statistik durasi penanganan, pemetaan sebaran titik, dan skor kepuasan warga' },
  emergency: { title: 'Pusat Siaga Tanggap Darurat', sub: 'Prioritas utama penanganan kedaruratan bencana & insiden kritis dinas' },
  todo: { title: 'Antrean Tugas Belum Dikerjakan', sub: 'Aduan baru terverifikasi yang menunggu tindakan petugas di lapangan' },
  doing: { title: 'Tugas Sedang Dikerjakan', sub: 'Proses investigasi fisik dan perbaikan oleh satuan tugas' },
  done: { title: 'Arsip Penugasan Selesai', sub: 'Laporan tuntas dilengkapi foto dokumentasi bukti pengerjaan' },
  reports: { title: 'Rekapitulasi & Pelaporan Resmi Dinas', sub: 'Unduh rekap berkala dan cetak Berita Acara untuk pimpinan' }
};

export default function OpdHeader({
  currentTab,
  onToggleSidebar,
  isSidebarOpen = true,
  theme = 'light',
  onToggleTheme,
  onRefresh,
  isLoading,
  currentUser,
  searchQuery,
  setSearchQuery
}) {
  const departmentName = currentUser?.department?.name || 'Dinas Terkait';
  const departmentCode = currentUser?.department?.code || 'OPD';

  const tabInfo = TAB_TITLES[currentTab] || {
    title: 'Portal Penugasan OPD',
    sub: 'Sistem Pengelolaan Pengaduan Masyarakat Kabupaten Sumedang'
  };

  const formattedDate = useMemo(() => {
    try {
      const now = new Date();
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(now);
    } catch {
      return 'Sabtu, 3 Oktober 2026';
    }
  }, []);

  return (
    <header className="h-16 sm:h-20 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 transition-colors shadow-2xs shrink-0">
      {/* Left: Tombol Buka/Tutup Sidebar & Breadcrumb SPM 1.0 / Nama Page */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer shadow-2xs shrink-0"
          title={isSidebarOpen ? "Perkecil Menu (Mode Ikon)" : "Buka Menu Lengkap"}
          aria-label="Buka Tutup Sidebar"
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="w-5 h-5" />
          ) : (
            <PanelLeft className="w-5 h-5" />
          )}
        </button>

        {/* Format Breadcrumb: SPM 1.0 / [Nama Page] */}
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold font-mono text-xs tracking-wider border border-blue-200 dark:border-blue-800 shadow-2xs shrink-0">
            <span>OPD &bull; {departmentCode}</span>
          </span>
          <span className="text-gray-300 dark:text-gray-700 font-semibold shrink-0">/</span>
          <span className="text-gray-900 dark:text-white font-extrabold text-sm sm:text-base tracking-tight truncate">
            {tabInfo.title}
          </span>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Global Search Input with ⌘K Badge */}
        <div className="relative hidden xl:block w-72">
          <Search className="w-4 h-4 text-gray-400 dark:text-[#4d6657] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor tiket, lokasi, pelapor..."
            className="w-full pl-10 pr-10 py-1.5 bg-gray-50 dark:bg-[#0b110e] border border-gray-200 dark:border-[#17231c] rounded-xl text-xs text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-[#41594d] focus:outline-none focus:ring-1 focus:ring-[#00e599]/40 focus:border-[#00e599]/60 transition-all font-medium"
          />
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-gray-400 dark:text-[#4d6657] bg-gray-100 dark:bg-[#121c17] border border-gray-200 dark:border-[#1a2820]">
            ⌘K
          </span>
        </div>

        {/* Tanggal & Hari Real-time */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-[#0b110e] border border-gray-200/80 dark:border-[#17231c] text-xs font-semibold text-gray-600 dark:text-[#8ea89a]">
          <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-[#00e599] shrink-0" />
          <span>{formattedDate}</span>
        </div>

        {/* Tombol Segarkan Data (+ New Deploy style) */}
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="px-3 py-1.5 rounded-xl bg-blue-600 dark:bg-[#00e599] hover:bg-blue-700 dark:hover:bg-[#00f59b] text-white dark:text-[#04160d] text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
          title="Segarkan Data Penugasan"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Sinkronisasi</span>
        </button>

        {/* Toggle Dark/Light Mode */}
        <button
          onClick={onToggleTheme}
          className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-[#0b110e] dark:hover:bg-[#121c17] border border-gray-200 dark:border-[#17231c] text-gray-700 dark:text-[#8ea89a] hover:dark:text-[#00e599] transition-all cursor-pointer"
          title={`Ubah ke Mode ${theme === 'dark' ? 'Terang' : 'Gelap'}`}
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#00e599]" />
          ) : (
            <Moon className="w-4 h-4 text-gray-600" />
          )}
        </button>
      </div>
    </header>
  );
}
