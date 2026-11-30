import React from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  TrendingUp,
  MapPin,
  Building2,
  Star,
  Flame,
  Clock,
  Inbox,
  Building,
  Layers,
  Users,
  FileSpreadsheet,
  ExternalLink,
  LogOut,
  ChevronDown,
  Tags,
  Timer,
  Ban,
  Database,
  ClipboardList,
  BarChart3,
  FileText
} from 'lucide-react';

export default function AdminSidebar({
  currentTab,
  setCurrentTab,
  categorySubPage = 'categories',
  onSelectCategorySubPage,
  pendingCount = 0,
  onBackToPublic,
  onLogout,
  isCollapsed = false,
  onToggleCollapse,
  currentUser = null
}) {
  const [openSections, setOpenSections] = React.useState({
    dashboard_group: true,
    complaints_group: true,
    master_data_group: true,
    reports_group: true
  });
  const [isPengaduanOpen, setIsPengaduanOpen] = React.useState(currentTab === 'categories');

  const toggleSection = (sectionId) => {
    setOpenSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  React.useEffect(() => {
    if (currentTab === 'categories') {
      setIsPengaduanOpen(true);
    }
    // Otomatis buka grup tempat tab aktif berada
    if (['overview', 'analytics_trends', 'analytics_regions', 'analytics_opd', 'analytics_csat', 'disasters'].includes(currentTab)) {
      setOpenSections((prev) => ({ ...prev, dashboard_group: true }));
    } else if (['verification_queue', 'complaints'].includes(currentTab)) {
      setOpenSections((prev) => ({ ...prev, complaints_group: true }));
    } else if (['departments', 'categories', 'users', 'regions'].includes(currentTab)) {
      setOpenSections((prev) => ({ ...prev, master_data_group: true }));
    } else if (currentTab === 'reports') {
      setOpenSections((prev) => ({ ...prev, reports_group: true }));
    }
  }, [currentTab]);
  const userName = currentUser?.name || 'Ramdhani (Super Administrator)';
  const userRole = currentUser?.role === 'officer' ? 'Petugas Lapangan' : 'Super Administrator';
  const userAvatar = currentUser?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80';

  const handleNavClick = (tab) => {
    setCurrentTab(tab);
    if (typeof window !== 'undefined' && window.innerWidth < 768 && !isCollapsed && onToggleCollapse) {
      onToggleCollapse();
    }
  };

  // Struktur navigasi dikelompokkan dengan Menu Dropdown Induk Berikon (Dashboard, Pengaduan, Master Data, Laporan)
  const menuSections = [
    {
      id: 'dashboard_group',
      title: 'Dashboard',
      icon: BarChart3,
      items: [
        {
          id: 'overview',
          targetTab: 'overview',
          label: 'Utama',
          subLabel: 'Ringkasan Eksekutif',
          icon: LayoutDashboard,
          isActive: currentTab === 'overview'
        },
        {
          id: 'trends',
          targetTab: 'analytics_trends',
          label: 'Pipeline & SLA',
          icon: TrendingUp,
          isActive: currentTab === 'analytics_trends'
        },
        {
          id: 'regions',
          targetTab: 'analytics_regions',
          label: 'Sebaran Wilayah',
          icon: MapPin,
          isActive: currentTab === 'analytics_regions'
        },
        {
          id: 'opd',
          targetTab: 'analytics_opd',
          label: 'Kinerja OPD',
          icon: Building2,
          isActive: currentTab === 'analytics_opd'
        },
        {
          id: 'csat',
          targetTab: 'analytics_csat',
          label: 'Kategori & CSAT',
          icon: Star,
          isActive: currentTab === 'analytics_csat'
        },
        {
          id: 'disasters',
          targetTab: 'disasters',
          label: 'Pusat Bencana',
          icon: Flame,
          isActive: currentTab === 'disasters'
        }
      ]
    },
    {
      id: 'complaints_group',
      title: 'Pengaduan',
      icon: ClipboardList,
      badge: pendingCount > 0 ? pendingCount : null,
      items: [
        {
          id: 'verification_queue',
          targetTab: 'verification_queue',
          label: 'Antrean Verifikasi',
          icon: Clock,
          badge: pendingCount > 0 ? pendingCount : null,
          isActive: currentTab === 'verification_queue'
        },
        {
          id: 'complaints',
          targetTab: 'complaints',
          label: 'Data Pengajuan',
          icon: Inbox,
          isActive: currentTab === 'complaints'
        }
      ]
    },
    {
      id: 'master_data_group',
      title: 'Master Data',
      icon: Database,
      items: [
        {
          id: 'departments',
          targetTab: 'departments',
          label: 'Dinas & Satuan OPD',
          icon: Building,
          isActive: currentTab === 'departments'
        },
        {
          id: 'categories',
          targetTab: 'categories',
          label: 'Pengaduan',
          icon: Layers,
          isActive: currentTab === 'categories',
          children: [
            { id: 'categories', label: 'Kategori Pengaduan', icon: Tags },
            { id: 'classifications', label: 'Klasifikasi Laporan', icon: Flame },
            { id: 'urgency_levels', label: 'Prioritas & SLA', icon: Timer },
            { id: 'rejection_reasons', label: 'Alasan Penolakan', icon: Ban }
          ]
        },
        {
          id: 'users',
          targetTab: 'users',
          label: 'Manajemen Akun',
          icon: Users,
          isActive: currentTab === 'users'
        },
        {
          id: 'regions_master',
          targetTab: 'regions',
          label: 'Wilayah & Desa',
          icon: MapPin,
          isActive: currentTab === 'regions'
        }
      ]
    },
    {
      id: 'reports_group',
      title: 'Laporan',
      icon: FileText,
      items: [
        {
          id: 'reports',
          targetTab: 'reports',
          label: 'Dokumen & Laporan',
          icon: FileSpreadsheet,
          isActive: currentTab === 'reports'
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
        className={`fixed top-0 left-0 h-screen z-40 md:z-30 bg-gray-100 dark:bg-gray-900 text-gray-700 dark:text-gray-300 flex flex-col justify-between shrink-0 border-r border-gray-200 dark:border-gray-800 select-none overflow-hidden transition-all duration-300 ease-in-out shadow-xl md:shadow-none ${isCollapsed
            ? '-translate-x-full md:translate-x-0 md:w-[68px]'
            : 'translate-x-0 w-64'
          }`}
      >
        {/* Brand Header */}
        <div className="h-16 sm:h-20 px-4 border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/90 flex items-center min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentTab('overview')}
            title={isCollapsed ? "SIPEMAS Admin" : undefined}
            className="flex items-center text-left min-w-0 cursor-pointer w-full"
          >
            <div className="w-9 h-9 rounded-xl bg-gray-900 dark:bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <ShieldCheck className="w-5 h-5 shrink-0" />
            </div>
            <div className={`min-w-0 transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
              isCollapsed ? 'opacity-0 max-w-0 ml-0 pointer-events-none' : 'opacity-100 max-w-xs ml-3'
            }`}>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-gray-900 dark:text-white text-base tracking-tight">SIPEMAS</span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                  ADMIN
                </span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium truncate">Pusat Kendali Pengaduan</p>
            </div>
          </button>
        </div>

        {/* Scrollable Navigation Menu dengan Section Dropdown Berikon */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-2 overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {menuSections.map((section) => {
            const SectionIcon = section.icon || LayoutDashboard;
            const isSectionOpen = Boolean(openSections[section.id]);
            const hasActiveChild = section.items.some((it) => it.isActive);

            return (
              <div key={section.id} className="space-y-1">
                {/* Tombol Dropdown Section Header (Dashboard, Pengaduan, Master Data, Laporan) */}
                {isCollapsed ? (
                  <div className="px-2.5 py-1 flex items-center min-h-[20px]">
                    <div className="w-full border-t border-gray-300/80 dark:border-gray-700/80" />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    className={`w-full flex items-center px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                      hasActiveChild
                        ? 'bg-gray-200/80 dark:bg-gray-800/90 text-gray-900 dark:text-white font-extrabold'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-800/60 font-bold'
                    }`}
                  >
                    <div className="w-6 h-6 flex items-center justify-center shrink-0 relative">
                      <SectionIcon
                        className={`w-4 h-4 shrink-0 ${
                          hasActiveChild ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'
                        }`}
                      />
                    </div>
                    <div className="flex items-center justify-between min-w-0 flex-1 ml-2.5">
                      <span className="truncate">{section.title}</span>
                      <div className="flex items-center gap-1.5">
                        {section.badge && (
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0">
                            {section.badge}
                          </span>
                        )}
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 shrink-0 ${
                            isSectionOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </div>
                    </div>
                  </button>
                )}

                {/* Sub-menu Items (Menjorok ke kanan saat tidak collapsed) */}
                {(isCollapsed || isSectionOpen) && (
                  <div
                    className={
                      isCollapsed
                        ? 'space-y-0.5'
                        : 'ml-6 pl-2.5 border-l-2 border-gray-300/80 dark:border-gray-700 space-y-1 py-0.5'
                    }
                  >
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const hasChildren = Array.isArray(item.children) && item.children.length > 0;

                      if (hasChildren) {
                        return (
                          <div key={item.id} className="space-y-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (isCollapsed) {
                                  handleNavClick(item.targetTab);
                                  return;
                                }
                                if (currentTab !== item.targetTab) {
                                  setIsPengaduanOpen(true);
                                  if (onSelectCategorySubPage) {
                                    onSelectCategorySubPage(categorySubPage || 'categories');
                                  } else {
                                    handleNavClick(item.targetTab);
                                  }
                                } else {
                                  setIsPengaduanOpen((prev) => !prev);
                                }
                              }}
                              title={isCollapsed ? item.label : undefined}
                              aria-label={item.label}
                              className={`w-full flex items-center px-2.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
                                item.isActive
                                  ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-xs border border-gray-200 dark:border-gray-700 font-bold'
                                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/60 dark:hover:bg-gray-800/60 font-medium'
                              }`}
                            >
                              <div className="w-5 h-5 flex items-center justify-center shrink-0 relative">
                                <Icon className={`w-3.5 h-3.5 shrink-0 ${item.isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`} />
                              </div>
                              <div
                                className={`flex items-center justify-between min-w-0 flex-1 transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
                                  isCollapsed ? 'opacity-0 max-w-0 ml-0 pointer-events-none' : 'opacity-100 max-w-xs ml-2'
                                }`}
                              >
                                <span className="truncate">{item.label}</span>
                                <ChevronDown
                                  className={`w-3.5 h-3.5 shrink-0 ml-2 transition-transform duration-200 ${
                                    isPengaduanOpen ? 'rotate-180' : ''
                                  }`}
                                />
                              </div>
                            </button>

                            {/* Sub-menu Level 2 di bawah Pengaduan (Master Data) */}
                            {!isCollapsed && isPengaduanOpen && (
                              <div className="ml-5 pl-2.5 border-l-2 border-gray-300/80 dark:border-gray-700 space-y-1 py-0.5">
                                {item.children.map((child) => {
                                  const isChildActive = item.isActive && categorySubPage === child.id;
                                  const ChildIcon = child.icon || Tags;
                                  return (
                                    <button
                                      key={child.id}
                                      type="button"
                                      onClick={() => {
                                        if (onSelectCategorySubPage) {
                                          onSelectCategorySubPage(child.id);
                                        } else {
                                          handleNavClick(item.targetTab);
                                        }
                                        if (typeof window !== 'undefined' && window.innerWidth < 768 && !isCollapsed && onToggleCollapse) {
                                          onToggleCollapse();
                                        }
                                      }}
                                      className={`w-full text-left pl-2 pr-2 py-1.5 rounded-lg text-[11px] transition-colors cursor-pointer flex items-center gap-2 ${
                                        isChildActive
                                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold shadow-2xs'
                                          : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/60 dark:hover:bg-gray-800/60 font-medium'
                                      }`}
                                    >
                                      <ChildIcon
                                        className={`w-3.5 h-3.5 shrink-0 ${
                                          isChildActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'
                                        }`}
                                      />
                                      <span className="truncate">{child.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      }

                      return (
                        <button
                          key={item.id}
                          onClick={() => handleNavClick(item.targetTab)}
                          title={isCollapsed ? item.label : undefined}
                          aria-label={item.label}
                          className={`w-full flex items-center px-2.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
                            item.isActive
                              ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-xs border border-gray-200 dark:border-gray-700 font-bold'
                              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/60 dark:hover:bg-gray-800/60 font-medium'
                          }`}
                        >
                          <div className="w-5 h-5 flex items-center justify-center shrink-0 relative">
                            <Icon className={`w-3.5 h-3.5 shrink-0 ${item.isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`} />
                            {item.badge && isCollapsed && (
                              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-gray-100 dark:ring-gray-900" />
                            )}
                          </div>
                          <div
                            className={`flex items-center justify-between min-w-0 flex-1 transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
                              isCollapsed ? 'opacity-0 max-w-0 ml-0 pointer-events-none' : 'opacity-100 max-w-xs ml-2'
                            }`}
                          >
                            <span className="truncate">{item.label}</span>
                            {item.badge && (
                              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0 ml-2">
                                {item.badge}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bagian Bawah: Profil & Web Warga */}
        <div className="p-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 space-y-2 shrink-0">
          {/* Tombol Lihat Web Warga */}
          <button
            onClick={onBackToPublic}
            title={isCollapsed ? "Lihat Web Warga" : undefined}
            aria-label="Lihat Web Warga"
            className="w-full flex items-center px-2.5 py-2 rounded-lg text-xs font-semibold text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 transition-colors cursor-pointer shadow-2xs"
          >
            <div className="w-6 h-6 flex items-center justify-center shrink-0">
              <ExternalLink className="w-4 h-4 text-gray-500 dark:text-gray-400 shrink-0" />
            </div>
            <span className={`transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
              isCollapsed ? 'opacity-0 max-w-0 ml-0 pointer-events-none' : 'opacity-100 max-w-xs ml-2.5'
            }`}>
              Lihat Web Warga
            </span>
          </button>

          {/* Profil Admin */}
          <div className="flex items-center justify-between pt-1 min-w-0 px-1.5">
            <div className="flex items-center min-w-0">
              <div
                title={`${userName} (${userRole})`}
                className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden ring-1 ring-gray-300 dark:ring-gray-700 shrink-0 cursor-pointer"
              >
                <img
                  src={userAvatar}
                  alt="Admin"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className={`min-w-0 transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
                isCollapsed ? 'opacity-0 max-w-0 ml-0 pointer-events-none' : 'opacity-100 max-w-[120px] ml-2.5'
              }`}>
                <div className="text-xs font-bold text-gray-900 dark:text-white leading-tight truncate">{userName}</div>
                <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate">{userRole}</div>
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
