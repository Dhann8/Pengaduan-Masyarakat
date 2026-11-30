import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { api } from '../../services/api';
import ComplaintDetailModal from '../../components/ui/ComplaintDetailModal';
import OpdSidebar from './layout/Sidebar';
import OpdHeader from './layout/Header';
import OpdOverview from './Overview';
import OpdComplaintsManager from './complaints/ComplaintsManager';
import OpdUpdateProgressModal from './complaints/components/UpdateProgressModal';
import OpdAnalyticsManager from './analytics/AnalyticsManager';
import OpdDisasterCenter from './DisasterCenter';
import OpdReportsExport from './ReportsExport';
import { playNotificationChime, triggerBrowserNotification } from '../../utils/audioNotification';
import { Flame, Bell, X, ArrowRight, MapPin } from 'lucide-react';

export default function Dashboard({ currentUser, onLogout, onBackToPublic }) {
  const [assignments, setAssignments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [currentTab, setCurrentTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailComplaint, setDetailComplaint] = useState(null);
  const [progressTarget, setProgressTarget] = useState(null);
  const [newAssignmentToast, setNewAssignmentToast] = useState(null);

  // Status buka-tutup sidebar responsif yang sama dengan Admin Utama
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sipemas_opd_sidebar_open');
      if (saved !== null) return saved === 'true';
      return window.innerWidth >= 1024;
    }
    return true;
  });

  const [theme, setTheme] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('sipemas_theme') || 'light' : 'light'
  );

  const departmentName = currentUser?.department?.name || 'Dinas Terkait';
  const departmentCode = currentUser?.department?.code || 'OPD';

  // Sinkronisasi tema dengan root document
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('sipemas_theme', theme);
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('sipemas_opd_sidebar_open', String(next));
      }
      return next;
    });
  };

  // Muat penugasan resmi dari backend yang dialokasikan Admin Utama
  const loadAssignments = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await api.getOfficerAssignments({ per_page: 'all' });
      setAssignments(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(err.message || 'Gagal memuat daftar penugasan dinas.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssignments();
    const intervalId = setInterval(loadAssignments, 30000);
    return () => clearInterval(intervalId);
  }, [loadAssignments]);

  // Pantau penugasan baru dari Admin Utama
  const prevCountRef = React.useRef(assignments.length);
  useEffect(() => {
    if (assignments.length > prevCountRef.current && prevCountRef.current > 0) {
      playNotificationChime();
      const latest = assignments[0];
      if (latest) {
        setNewAssignmentToast(latest);
        triggerBrowserNotification(`📢 Penugasan Baru dari Admin Utama: ${latest.title}`, {
          body: `Tiket ${latest.ticket_code} - ${latest.location_name}`
        });
      }
    }
    prevCountRef.current = assignments.length;
  }, [assignments]);

  // Statistik & Hitungan Berdasarkan Status Penugasan
  const counts = useMemo(() => ({
    todo: assignments.filter((c) => ['verified', 'pending', 'submitted'].includes(c.status)).length,
    doing: assignments.filter((c) => c.status === 'in_progress').length,
    done: assignments.filter((c) => ['resolved', 'closed'].includes(c.status)).length,
    emergency: assignments.filter((c) => c.is_emergency && ['pending', 'submitted', 'verified', 'in_progress'].includes(c.status)).length,
    total: assignments.length
  }), [assignments]);

  // Handler Submit Progres & Berita Acara Lapangan
  const handleSubmitProgress = async (ticketCode, formData) => {
    await api.submitOfficerProgress(ticketCode, formData);
    await loadAssignments();
  };

  const handleStartProgress = (complaint) => {
    setProgressTarget({ complaint, status: 'in_progress' });
  };

  const handleUpdateProgress = (complaint) => {
    setProgressTarget({ complaint, status: 'resolved' });
  };

  // Render view konten sesuai tab aktif
  const renderTabContent = () => {
    switch (currentTab) {
      case 'overview':
        return (
          <OpdOverview
            assignments={assignments}
            counts={counts}
            onSelectComplaint={(c) => setDetailComplaint(c)}
            onStartProgress={handleStartProgress}
            onUpdateProgress={handleUpdateProgress}
            onNavigateTab={(tab) => setCurrentTab(tab)}
            departmentName={departmentName}
            departmentCode={departmentCode}
          />
        );

      case 'assignments':
      case 'todo':
      case 'doing':
      case 'done':
        return (
          <OpdComplaintsManager
            assignments={assignments}
            onSelectComplaint={(c) => setDetailComplaint(c)}
            onStartProgress={handleStartProgress}
            onUpdateProgress={handleUpdateProgress}
            statusFilter={currentTab === 'assignments' ? 'all' : currentTab}
            setStatusFilter={(status) => {
              if (['todo', 'doing', 'done'].includes(status)) {
                setCurrentTab(status);
              } else {
                setCurrentTab('assignments');
              }
            }}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            departmentName={departmentName}
          />
        );

      case 'analytics':
        return (
          <OpdAnalyticsManager
            assignments={assignments}
            counts={counts}
            departmentName={departmentName}
            departmentCode={departmentCode}
          />
        );

      case 'emergency':
        return (
          <OpdDisasterCenter
            assignments={assignments}
            onSelectComplaint={(c) => setDetailComplaint(c)}
            onStartProgress={handleStartProgress}
            onUpdateProgress={handleUpdateProgress}
            departmentName={departmentName}
          />
        );

      case 'reports':
        return (
          <OpdReportsExport
            assignments={assignments}
            counts={counts}
            departmentName={departmentName}
            departmentCode={departmentCode}
            currentUser={currentUser}
          />
        );

      default:
        return (
          <OpdOverview
            assignments={assignments}
            counts={counts}
            onSelectComplaint={(c) => setDetailComplaint(c)}
            onStartProgress={handleStartProgress}
            onUpdateProgress={handleUpdateProgress}
            onNavigateTab={(tab) => setCurrentTab(tab)}
            departmentName={departmentName}
            departmentCode={departmentCode}
          />
        );
    }
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark bg-gray-950 text-gray-100' : 'bg-gray-50/70 text-gray-800'} flex flex-col md:flex-row antialiased font-sans transition-colors duration-200 overflow-x-clip`}>
      {/* Sidebar Navigasi Command Center OPD */}
      <OpdSidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        counts={counts}
        onBackToPublic={onBackToPublic}
        onLogout={onLogout}
        isCollapsed={!isSidebarOpen}
        onToggleCollapse={toggleSidebar}
        currentUser={currentUser}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
          isSidebarOpen ? 'md:ml-64' : 'md:ml-[68px]'
        }`}
      >
        {/* Header OPD */}
        <OpdHeader
          currentTab={currentTab}
          onToggleSidebar={toggleSidebar}
          isSidebarOpen={isSidebarOpen}
          theme={theme}
          onToggleTheme={toggleTheme}
          onRefresh={loadAssignments}
          isLoading={isLoading}
          currentUser={currentUser}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
        />

        {/* Dynamic Tab Body */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {loadError && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between">
              <span>{loadError}</span>
              <button
                onClick={loadAssignments}
                className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {renderTabContent()}
        </main>
      </div>

      {/* Detail Aduan Modal */}
      {detailComplaint && (
        <ComplaintDetailModal
          complaint={detailComplaint}
          onClose={() => setDetailComplaint(null)}
        />
      )}

      {/* Modal Update Progres & Berita Acara Lapangan */}
      {progressTarget && (
        <OpdUpdateProgressModal
          complaint={progressTarget.complaint}
          initialStatus={progressTarget.status}
          onClose={() => setProgressTarget(null)}
          onSubmit={handleSubmitProgress}
        />
      )}

      {/* Toast Alert Penugasan Baru */}
      {newAssignmentToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-white dark:bg-gray-900 border-2 border-blue-500 rounded-2xl shadow-2xl p-4 animate-in slide-in-from-bottom-5 duration-300">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/70 text-blue-600 flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-blue-600 tracking-wider">
                  Penugasan Baru Diterima
                </span>
                <h4 className="text-xs font-bold text-gray-900 dark:text-white line-clamp-1">
                  {newAssignmentToast.title}
                </h4>
                <p className="text-[11px] text-gray-500 mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-gray-400" />
                  <span className="truncate">{newAssignmentToast.location_name}</span>
                </p>
              </div>
            </div>
            <button
              onClick={() => setNewAssignmentToast(null)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold text-gray-500">
              {newAssignmentToast.ticket_code}
            </span>
            <button
              onClick={() => {
                setDetailComplaint(newAssignmentToast);
                setNewAssignmentToast(null);
              }}
              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Lihat Detail</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
