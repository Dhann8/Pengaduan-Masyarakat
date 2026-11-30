import React, { useMemo } from 'react';
import { Search, Bell, Sun, Moon, PanelLeft, PanelLeftClose, ShieldCheck } from 'lucide-react';

export default function AdminHeader({ 
  title, 
  searchQuery, 
  setSearchQuery, 
  theme = 'light',
  toggleTheme,
  onOpenNotifications,
  unreadNotificationsCount = 0,
  onToggleSidebar,
  isSidebarOpen = true
}) {
  // Format Hari, Tanggal, Bulan, Tahun (Bahasa Indonesia)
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
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold font-mono text-xs tracking-wider border border-gray-200 dark:border-gray-700 shadow-2xs shrink-0">
            <span>SPM 1.0</span>
          </span>
          <span className="text-gray-300 dark:text-gray-700 font-semibold shrink-0">/</span>
          <span className="text-gray-900 dark:text-white font-extrabold text-sm sm:text-base tracking-tight truncate">
            {title}
          </span>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        
        {/* Global Admin Search */}
        <div className="relative hidden xl:block w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari tiket, dinas, lokasi..."
            className="w-full pl-10 pr-4 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:bg-white dark:focus:bg-gray-800 transition-all"
          />
        </div>

        {/* 1. TANGGAL, HARI, TAHUN */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 shadow-2xs">
          <span className="whitespace-nowrap">{formattedDate}</span>
        </div>

        {/* 2. TOMBOL NOTIFIKASI WEB (SIDEBAR KANAN) */}
        <button
          onClick={onOpenNotifications}
          className="relative p-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer shadow-2xs"
          title="Buka Pusat Notifikasi Web (Sidebar Kanan)"
          aria-label="Notifikasi Web"
        >
          <Bell className="w-4 h-4" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center animate-pulse shadow-xs">
              {unreadNotificationsCount}
            </span>
          )}
        </button>

        {/* 3. TOMBOL GANTI TEMA (DARK - LIGHT) */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer shadow-2xs"
          title={theme === 'dark' ? 'Ganti ke Mode Terang (Light Mode)' : 'Ganti ke Mode Gelap (Dark Mode)'}
          aria-label="Ganti Tema Tampilan"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400 transition-transform rotate-0" />
          ) : (
            <Moon className="w-4 h-4 text-gray-600 transition-transform -rotate-12" />
          )}
        </button>

      </div>

    </header>
  );
}

