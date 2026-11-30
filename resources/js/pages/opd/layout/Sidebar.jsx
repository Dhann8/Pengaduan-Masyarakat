import React from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  Inbox,
  TrendingUp,
  Flame,
  Clock,
  Wrench,
  CheckCircle2,
  FileSpreadsheet,
  ExternalLink,
  LogOut,
  Building2,
  Lock
} from 'lucide-react';

export default function OpdSidebar({
  currentTab,
  setCurrentTab,
  counts = { todo: 0, doing: 0, done: 0, emergency: 0, total: 0 },
  onBackToPublic,
  onLogout,
  isCollapsed = false,
  onToggleCollapse,
  currentUser = null
}) {
  const departmentName = currentUser?.department?.name || 'Dinas Terkait';
  const departmentCode = currentUser?.department?.code || 'OPD';
  const officerName = currentUser?.name || 'Petugas Lapangan';
  const officerRole = `Admin OPD (${departmentCode})`;
  const officerAvatar = currentUser?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80';

  const handleNavClick = (tab) => {
    setCurrentTab(tab);
    if (typeof window !== 'undefined' && window.innerWidth < 768 && !isCollapsed && onToggleCollapse) {
      onToggleCollapse();
    }
  };

  const menuSections = [
    {
      id: 'main_group',
      title: 'Pusat Kendali OPD',
      items: [
        {
          id: 'overview',
          label: 'Utama',
          subLabel: 'Ringkasan Eksekutif',
          icon: LayoutDashboard,
          badge: null
        },
        {
          id: 'assignments',
          label: 'Semua Tugas Masuk',
          subLabel: 'Dari Admin Utama',
          icon: Inbox,
          badge: counts.total > 0 ? counts.total : null,
          badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-800'
        },
        {
          id: 'analytics',
          label: 'Kinerja & Analitik',
          subLabel: 'SLA & Wilayah',
          icon: TrendingUp,
          badge: null
        },
        {
          id: 'emergency',
          label: 'Pusat Kedaruratan',
          subLabel: 'Siaga Bencana',
          icon: Flame,
          badge: counts.emergency > 0 ? counts.emergency : null,
          badgeColor: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-200 dark:border-rose-800'
        }
      ]
    },
    {
      id: 'pipeline_group',
      title: 'Filter Status Tugas',
      items: [
        {
          id: 'todo',
          label: 'Belum Dikerjakan',
          subLabel: 'Antrean Tindak Lanjut',
          icon: Clock,
          badge: counts.todo > 0 ? counts.todo : null,
          badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-800'
        },
        {
          id: 'doing',
          label: 'Sedang Dikerjakan',
          subLabel: 'Investigasi / Lapangan',
          icon: Wrench,
          badge: counts.doing > 0 ? counts.doing : null,
          badgeColor: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
        },
        {
          id: 'done',
          label: 'Selesai Ditangani',
          subLabel: 'Bukti Terverifikasi',
          icon: CheckCircle2,
          badge: counts.done > 0 ? counts.done : null,
          badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
        }
      ]
    },
    {
      id: 'reports_group',
      title: 'Laporan',
      items: [
        {
          id: 'reports',
          label: 'Dokumen & Rekap',
          subLabel: 'Berita Acara Dinas',
          icon: FileSpreadsheet,
          badge: null
        }
      ]
    }
  ];

  return (
    <>
      {/* Mobile Backdrop saat sidebar terbuka di layar kecil */}
      {!isCollapsed && (
        <div
          onClick={onToggleCollapse}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-30 md:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-screen z-40 md:z-30 bg-gray-100 dark:bg-gray-900 text-gray-700 dark:text-gray-300 flex flex-col justify-between shrink-0 border-r border-gray-200 dark:border-gray-800 select-none overflow-hidden transition-all duration-300 ease-in-out shadow-xl md:shadow-none ${
          isCollapsed
            ? '-translate-x-full md:translate-x-0 md:w-[68px]'
            : 'translate-x-0 w-64'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 sm:h-20 px-4 border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/90 flex items-center min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentTab('overview')}
            title={isCollapsed ? `SIPEMAS OPD - ${departmentCode}` : undefined}
            className="flex items-center text-left min-w-0 cursor-pointer w-full"
          >
            <div className="w-9 h-9 rounded-xl bg-gray-900 dark:bg-[#00e599] text-white dark:text-[#04160d] flex items-center justify-center shadow-xs shrink-0 font-bold">
              <Building2 className="w-5 h-5 shrink-0" />
            </div>
            <div
              className={`min-w-0 transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
                isCollapsed ? 'opacity-0 max-w-0 ml-0 pointer-events-none' : 'opacity-100 max-w-xs ml-3'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-gray-900 dark:text-white text-base tracking-tight">SIPEMAS</span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-blue-100 text-blue-700 dark:bg-[#0d241a] dark:text-[#00f59b] border border-blue-200 dark:border-[#184732]">
                  {departmentCode}
                </span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-[#6d8a7a] font-medium truncate" title={departmentName}>
                {departmentName}
              </p>
            </div>
          </button>
        </div>

        {/* Scrollable Navigation Menu */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-3.5 overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {menuSections.map((section) => (
            <div key={section.id} className="space-y-1">
              {/* Text Label Section Header */}
              <div className="px-2.5 py-1 flex items-center min-h-[20px]">
                {isCollapsed ? (
                  <div className="w-full border-t border-gray-300/80 dark:border-[#17231c]" />
                ) : (
                  <span className="text-[10px] font-black uppercase tracking-wider text-gray-400 dark:text-[#496355] select-none truncate">
                    {section.title}
                  </span>
                )}
              </div>

              {/* Sub-menu Items */}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavClick(item.id)}
                      title={isCollapsed ? item.label : undefined}
                      aria-label={item.label}
                      className={`w-full flex items-center px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-white dark:bg-[#0d241a] text-blue-600 dark:text-[#00f59b] shadow-xs border border-gray-200 dark:border-[#184732] font-bold'
                          : 'text-gray-600 dark:text-[#7b9487] hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/60 dark:hover:bg-[#0e1612] font-medium'
                      }`}
                    >
                      <div className="w-6 h-6 flex items-center justify-center shrink-0 relative">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-blue-600 dark:text-[#00f59b]' : 'text-gray-500 dark:text-[#4d6657]'
                          }`}
                        />
                        {item.badge && isCollapsed && (
                          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-blue-600 dark:bg-[#00e599] ring-2 ring-gray-100 dark:ring-[#060907]" />
                        )}
                      </div>
                      <div
                        className={`flex items-center justify-between min-w-0 flex-1 transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
                          isCollapsed ? 'opacity-0 max-w-0 ml-0 pointer-events-none' : 'opacity-100 max-w-xs ml-2.5'
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        {item.badge && (
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-black border shrink-0 ml-2 ${
                              item.badgeColor || 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Access Restriction Notice */}
          {!isCollapsed && (
            <div className="mx-1 p-3 rounded-xl bg-gray-200/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700/60 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                <Lock className="w-3 h-3" />
                <span>Akses Terbatas OPD</span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                Hanya menampilkan data pengaduan yang disalurkan resmi dari Admin Utama.
              </p>
            </div>
          )}
        </nav>

        {/* Footer: Profil Officer */}
        <div className="p-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 space-y-2 shrink-0">
          <div className="flex items-center justify-between pt-1 min-w-0 px-1.5">
            <div className="flex items-center min-w-0">
              <div
                title={`${officerName} (${officerRole})`}
                className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden ring-1 ring-gray-300 dark:ring-gray-700 shrink-0 cursor-pointer"
              >
                <img src={officerAvatar} alt="Officer" className="w-full h-full object-cover" />
              </div>
              <div
                className={`min-w-0 transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
                  isCollapsed ? 'opacity-0 max-w-0 ml-0 pointer-events-none' : 'opacity-100 max-w-[120px] ml-2.5'
                }`}
              >
                <div className="text-xs font-bold text-gray-900 dark:text-white leading-tight truncate">
                  {officerName}
                </div>
                <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate">{officerRole}</div>
              </div>
            </div>

            <button
              title="Keluar"
              aria-label="Keluar"
              onClick={onLogout || onBackToPublic}
              className={`p-1.5 rounded-lg text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-gray-200/70 dark:hover:bg-gray-800 transition-all duration-300 cursor-pointer shrink-0 ${
                isCollapsed ? 'opacity-0 max-w-0 p-0 pointer-events-none overflow-hidden' : 'opacity-100'
              }`}
            >
              <LogOut className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
