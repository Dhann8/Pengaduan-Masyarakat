import React, { useState, useEffect } from 'react';
import AdminSidebar from '../../components/layout/Sidebar';
import AdminHeader from '../../components/layout/Header';
import AdminOverview from './Overview';
import AdminAnalyticsTrends from './analytics/Trends';
import AdminAnalyticsRegions from './analytics/Regions';
import AdminAnalyticsOPD from './analytics/OPD';
import AdminAnalyticsCSAT from './analytics/CSAT';
import AdminComplaintsManager from './complaints/ComplaintsManager';
import AdminVerificationQueue from './complaints/VerificationQueue';
import AdminDisasterCenter from './DisasterCenter';
import AdminDepartmentsManager from './DepartmentsManager';
import AdminCategoriesManager from './CategoriesManager';
import AdminUsersManager from './users/UsersManager';
import AdminRegionsManager from './RegionsManager';
import AdminReportsExport from './ReportsExport';
import AdminNotificationDrawer from './NotificationDrawer';

import AdminVerifyModal from './complaints/components/VerifyModal';
import AdminUpdateProgressModal from './complaints/components/UpdateProgressModal';
import ComplaintDetailModal from '../../components/ui/ComplaintDetailModal';
import ConfirmActionModal from '../../components/ui/ConfirmActionModal';

import {
  MapPin,
  Flame,
  Bell,
  X,
  ArrowRight,
  Trash2,
  LogOut,
  ExternalLink,
  AlertCircle
} from 'lucide-react';
import { api } from '../../services/api';
import { playNotificationChime, triggerBrowserNotification } from '../../utils/audioNotification';
import { formatDateTime } from '../../utils/timeline';

// Helper URL Routing & Deep Linking untuk SPA Admin
const parseTabFromUrl = () => {
  if (typeof window === 'undefined') return { tab: 'overview', status: 'all', urgency: 'all' };
  const path = window.location.pathname.replace(/\/+$/, '');
  const searchParams = new URLSearchParams(window.location.search);
  const statusParam = searchParams.get('status') || 'all';
  const urgencyParam = searchParams.get('urgency') || 'all';

  if (path === '/admin' || path === '/admin/overview') return { tab: 'overview', status: 'all', urgency: 'all' };
  if (path === '/admin/analytics/trends' || path === '/admin/analytics-trends') return { tab: 'analytics_trends', status: 'all', urgency: 'all' };
  if (path === '/admin/analytics/regions' || path === '/admin/analytics-regions') return { tab: 'analytics_regions', status: 'all', urgency: 'all' };
  if (path === '/admin/analytics/opd' || path === '/admin/analytics-opd') return { tab: 'analytics_opd', status: 'all', urgency: 'all' };
  if (path === '/admin/analytics/csat' || path === '/admin/analytics-csat') return { tab: 'analytics_csat', status: 'all', urgency: 'all' };
  if (path === '/admin/disasters') return { tab: 'disasters', status: 'all', urgency: 'all' };
  if (path === '/admin/departments' || path === '/admin/departments/dinas') return { tab: 'departments', status: 'all', urgency: 'all', deptPage: 'dinas' };
  if (path === '/admin/departments/satuan-opd') return { tab: 'departments', status: 'all', urgency: 'all', deptPage: 'satuan_opd' };
  if (path === '/admin/categories') return { tab: 'categories', status: 'all', urgency: 'all', catPage: 'categories' };
  if (path === '/admin/categories/classifications') return { tab: 'categories', status: 'all', urgency: 'all', catPage: 'classifications' };
  if (path === '/admin/categories/priorities') return { tab: 'categories', status: 'all', urgency: 'all', catPage: 'urgency_levels' };
  if (path === '/admin/categories/rejection-reasons') return { tab: 'categories', status: 'all', urgency: 'all', catPage: 'rejection_reasons' };
  if (path === '/admin/users') return { tab: 'users', status: 'all', urgency: 'all' };
  if (path === '/admin/regions') return { tab: 'regions', status: 'all', urgency: 'all' };
  if (path === '/admin/reports') return { tab: 'reports', status: 'all', urgency: 'all' };
  if (path === '/admin/verification-queue' || path === '/admin/verifikasi' || path === '/admin/complaints/queue') return { tab: 'verification_queue', status: 'pending', urgency: 'all' };
  if (path === '/admin/complaints') return { tab: 'complaints', status: statusParam, urgency: urgencyParam };
  if (path === '/admin/complaints/pending') return { tab: 'verification_queue', status: 'pending', urgency: 'all' };
  if (path === '/admin/complaints/in_progress') return { tab: 'complaints', status: 'in_progress', urgency: urgencyParam };
  if (path === '/admin/complaints/resolved') return { tab: 'complaints', status: 'resolved', urgency: urgencyParam };

  return { tab: 'overview', status: 'all', urgency: 'all' };
};

const getUrlForTab = (tab, status = 'all', urgency = 'all') => {
  switch (tab) {
    case 'verification_queue': return '/admin/verifikasi';
    case 'analytics_trends': return '/admin/analytics/trends';
    case 'analytics_regions': return '/admin/analytics/regions';
    case 'analytics_opd': return '/admin/analytics/opd';
    case 'analytics_csat': return '/admin/analytics/csat';
    case 'disasters': return '/admin/disasters';
    case 'departments': return '/admin/departments';
    case 'categories': return '/admin/categories';
    case 'users': return '/admin/users';
    case 'regions': return '/admin/regions';
    case 'reports': return '/admin/reports';
    case 'complaints': {
      const params = new URLSearchParams();
      if (status && status !== 'all') params.set('status', status);
      if (urgency && urgency !== 'all') params.set('urgency', urgency);
      const qs = params.toString();
      return qs ? `/admin/complaints?${qs}` : '/admin/complaints';
    }
    case 'overview':
    default:
      return '/admin';
  }
};

export default function AdminDashboard({
  complaints,
  setComplaints,
  onBackToPublic,
  currentUser = null,
  onLogout
}) {
  const initialRoute = parseTabFromUrl();
  const [currentTab, setCurrentTab] = useState(initialRoute.tab);
  const [complaintFilterStatus, setComplaintFilterStatus] = useState(initialRoute.status);
  const [complaintFilterUrgency, setComplaintFilterUrgency] = useState(initialRoute.urgency || 'all');
  const [categorySubPage, setCategorySubPage] = useState(initialRoute.catPage || 'categories');
  const [departments, setDepartments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [regions, setRegions] = useState([]);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(true);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isLoadingRegions, setIsLoadingRegions] = useState(true);
  const [isLoadingComplaints, setIsLoadingComplaints] = useState(complaints.length === 0);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch real Departments, Categories, and Regions from Database API
  useEffect(() => {
    let isMounted = true;

    api.getAdminDepartments()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setDepartments(data);
        }
      })
      .catch((err) => console.log('Using default departments cache:', err))
      .finally(() => {
        if (isMounted) setIsLoadingDepartments(false);
      });

    api.getAdminCategories()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setCategories(data);
        }
      })
      .catch((err) => console.log('Using default categories cache:', err))
      .finally(() => {
        if (isMounted) setIsLoadingCategories(false);
      });

    api.getAdminRegionsMaster()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setRegions(data);
        }
      })
      .catch((err) => console.log('Using default regions cache:', err))
      .finally(() => {
        if (isMounted) setIsLoadingRegions(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Muat SEMUA pengaduan (termasuk status pending) dari API admin & segarkan berkala
  useEffect(() => {
    let isMounted = true;

    const loadAdminComplaints = (silent = false) => {
      api.getAdminComplaints({ per_page: 'all' }, { silent })
        .then((data) => {
          if (isMounted && Array.isArray(data)) {
            setComplaints(data);
          }
        })
        .catch((err) => console.warn('Gagal memuat pengaduan admin:', err))
        .finally(() => {
          if (isMounted && !silent) setIsLoadingComplaints(false);
        });
    };

    loadAdminComplaints(false);
    const intervalId = setInterval(() => loadAdminComplaints(true), 30000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  // Async API handlers for Departments CRUD
  const handleAddDepartment = async (newDept) => {
    try {
      const saved = await api.createAdminDepartment(newDept);
      setDepartments((prev) => [saved, ...prev]);
    } catch {
      setDepartments((prev) => [newDept, ...prev]);
    }
  };

  const handleUpdateDepartment = async (updated) => {
    try {
      const saved = await api.updateAdminDepartment(updated.id, updated);
      setDepartments((prev) => prev.map((d) => (d.id === updated.id ? saved : d)));
    } catch {
      setDepartments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    }
  };

  const handleDeleteDepartment = async (deptId) => {
    try {
      await api.deleteAdminDepartment(deptId);
    } catch (err) {
      console.warn('Delete department API error:', err);
    }
    setDepartments((prev) => prev.filter((d) => d.id !== deptId));
  };

  // Async API handlers for Categories CRUD
  const handleAddCategory = async (newCat) => {
    try {
      const saved = await api.createAdminCategory(newCat);
      setCategories((prev) => [saved, ...prev]);
    } catch {
      setCategories((prev) => [newCat, ...prev]);
    }
  };

  const handleUpdateCategory = async (updated) => {
    try {
      const saved = await api.updateAdminCategory(updated.id, updated);
      setCategories((prev) => prev.map((c) => (c.id === updated.id ? saved : c)));
    } catch {
      setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      await api.deleteAdminCategory(catId);
    } catch (err) {
      console.warn('Delete category API error:', err);
    }
    setCategories((prev) => prev.filter((c) => c.id !== catId));
  };

  // Sinkronisasi dengan tombol Back & Forward Browser
  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
        const { tab, status, urgency, catPage } = parseTabFromUrl();
        setCurrentTab(tab);
        setComplaintFilterStatus(status);
        setComplaintFilterUrgency(urgency || 'all');
        if (catPage) setCategorySubPage(catPage);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Theme (Dark - Light) State
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sipemas_theme') || 'light';
    }
    return 'light';
  });

  // Notifications State & Drawer (Real-Time from Database)
  const [notifications, setNotifications] = useState([]);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  const fetchNotifications = async (silent = false) => {
    try {
      const res = await api.getAdminNotifications({}, { silent });
      if (res && Array.isArray(res.data)) {
        setNotifications(res.data);
      }
    } catch (err) {
      console.log('Using local notifications fallback:', err);
    }
  };

  useEffect(() => {
    fetchNotifications(true);
    const interval = setInterval(() => fetchNotifications(true), 25000);
    return () => clearInterval(interval);
  }, []);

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
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const unreadNotificationsCount = notifications.filter(n => !n.is_read).length;

  // Real-Time Incoming Complaint Toast State
  const [newComplaintToast, setNewComplaintToast] = useState(null);

  // Monitor penambahan aduan secara real-time dari publik atau polling
  const prevComplaintsCountRef = React.useRef(complaints.length);
  useEffect(() => {
    if (complaints.length > prevComplaintsCountRef.current) {
      const latest = complaints[0];
      if (latest && ((latest.status === 'pending' || latest.status === 'submitted' || latest.status_label?.toLowerCase().includes('menunggu')) && latest.status !== 'verified' && latest.status !== 'rejected')) {
        playNotificationChime();
        triggerBrowserNotification(`📢 Pengaduan Baru: ${latest.title}`, {
          body: `Tiket ${latest.ticket_code} - ${latest.location_name}`
        });
        setNewComplaintToast({
          id: latest.id,
          ticket_code: latest.ticket_code,
          title: latest.title,
          location_name: latest.location_name,
          is_emergency: latest.is_emergency
        });
      }
    }
    prevComplaintsCountRef.current = complaints.length;
  }, [complaints]);

  // Auto-dismiss toast setelah 8 detik
  useEffect(() => {
    if (newComplaintToast) {
      const timer = setTimeout(() => {
        setNewComplaintToast(null);
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [newComplaintToast]);

  // Handler: Tolak Aduan Masuk
  const handleRejectComplaint = async (id, reason) => {
    const target = complaints.find((c) => c.id === id);
    if (target && target.ticket_code) {
      try {
        await api.verifyComplaint(target.ticket_code, {
          action: 'reject',
          notes: reason || 'Laporan tidak valid atau tidak memenuhi kriteria verifikasi.',
          rejection_reason: reason || 'Laporan tidak valid atau tidak memenuhi kriteria verifikasi.',
          is_emergency: false
        });
      } catch (err) {
        console.warn('API reject failed:', err);
      }
    }

    setComplaints((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          return {
            ...c,
            status: 'rejected',
            status_label: 'Laporan Ditolak',
            rejection_reason: reason,
            timeline: [
              ...(c.timeline || []),
              {
                time: formatDateTime(new Date()),
                actor: 'Super Admin Helpdesk',
                status: 'Laporan Ditolak',
                notes: `Alasan penolakan: ${reason}`
              }
            ]
          };
        }
        return c;
      })
    );
  };

  // Handler: Simulasikan Aduan Masuk Baru Kabupaten Sumedang

  // Modals
  const [selectedVerifyComplaint, setSelectedVerifyComplaint] = useState(null);
  const [selectedProgressComplaint, setSelectedProgressComplaint] = useState(null);
  const [selectedDetailComplaint, setSelectedDetailComplaint] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  const openConfirmModal = (config) => {
    setConfirmModal(config);
  };

  const closeConfirmModal = () => {
    if (isConfirmLoading) return;
    setConfirmModal(null);
  };

  const executeConfirmAction = async () => {
    if (!confirmModal?.onConfirm) {
      setConfirmModal(null);
      return;
    }
    setIsConfirmLoading(true);
    try {
      await confirmModal.onConfirm();
    } finally {
      setIsConfirmLoading(false);
      setConfirmModal(null);
    }
  };

  const requestSimulateComplaint = () => {
    openConfirmModal({
      variant: 'warning',
      icon: Bell,
      badgeLabel: 'Simulasi Sistem',
      title: 'Simulasikan Aduan Masuk Baru?',
      description: 'Sistem akan membuat satu laporan pengaduan contoh untuk menguji suara notifikasi, notifikasi desktop, dan antrean verifikasi.',
      details: [
        { label: 'Target Antrean', value: 'Antrean Verifikasi Admin' },
        { label: 'Efek Uji', value: 'Suara Chime, Toast & Drawer Notifikasi' }
      ],
      confirmLabel: 'Ya, Jalankan Simulasi',
      onConfirm: handleSimulateComplaint
    });
  };

  const requestBackToPublic = () => {
    openConfirmModal({
      variant: 'info',
      icon: ExternalLink,
      badgeLabel: 'Navigasi Portal',
      title: 'Buka Halaman Publik Warga?',
      description: 'Anda akan beralih dari Panel Admin ke halaman depan portal pengaduan warga. Sesi admin Anda tetap tersimpan.',
      details: [
        { label: 'Tujuan', value: 'Beranda Publik SIPEMAS' },
        { label: 'Status Sesi', value: 'Tetap Masuk' }
      ],
      confirmLabel: 'Ya, Buka Web Warga',
      onConfirm: () => {
        if (onBackToPublic) onBackToPublic();
      }
    });
  };

  const requestLogout = () => {
    openConfirmModal({
      variant: 'danger',
      icon: LogOut,
      badgeLabel: 'Konfirmasi Keluar',
      title: 'Keluar dari Panel Admin?',
      description: 'Sesi autentikasi administrator Anda pada perangkat ini akan diakhiri dan Anda harus masuk kembali untuk mengakses pusat kendali.',
      details: [
        { label: 'Akun Aktif', value: currentUser?.name || 'Super Administrator' },
        { label: 'Email', value: currentUser?.email || 'admin@sipemas.go.id' }
      ],
      confirmLabel: 'Ya, Keluar Sekarang',
      onConfirm: () => {
        if (onLogout) {
          onLogout();
        } else if (onBackToPublic) {
          onBackToPublic();
        }
      }
    });
  };

  // Counts
  const pendingCount = complaints.filter(
    (c) => (c.status === 'pending' || c.status === 'submitted' || c.status_label?.toLowerCase().includes('menunggu')) && c.status !== 'verified' && c.status !== 'rejected' && c.status !== 'in_progress' && c.status !== 'resolved'
  ).length;

  const verifiedCount = complaints.length - pendingCount;

  const emergencyCount = complaints.filter(
    (c) => c.is_emergency && c.status !== 'resolved'
  ).length;

  // Handler: Verifikasi Laporan
  const handleVerifyComplaint = async (id, payload) => {
    const target = complaints.find((c) => c.id === id);
    if (target && target.ticket_code) {
      const isApprove = payload.action === 'approve' || payload.status === 'verified';
      const apiPayload = {
        action: isApprove ? 'approve' : 'reject',
        department_id: payload.department_id || (payload.department_name && !isNaN(payload.department_name) ? Number(payload.department_name) : (target.department_id || departments[0]?.id || 1)),
        notes: payload.notes || payload.admin_notes || payload.rejection_reason || 'Laporan telah diverifikasi oleh admin.',
        is_emergency: Boolean(payload.is_emergency),
        priority: payload.is_emergency ? 'critical' : 'medium'
      };
      try {
        await api.verifyComplaint(target.ticket_code, apiPayload);
      } catch (err) {
        console.warn('API verify failed:', err);
        // Jika 404 (misal tiket simulasi yang belum tersimpan di DB), kita tetap izinkan update lokal
        if (err?.status === 404 || err?.message?.includes('not found') || String(id).length > 10) {
          console.log('Verifikasi lokal untuk tiket simulasi');
        } else {
          const firstError = err?.data?.errors ? Object.values(err.data.errors)[0]?.[0] : null;
          openConfirmModal({
            variant: 'danger',
            icon: AlertCircle,
            badgeLabel: 'Gagal Menyimpan',
            title: 'Verifikasi Gagal Disimpan',
            description: firstError || err.message || 'Terjadi kesalahan saat menghubungi server. Silakan coba lagi.',
            confirmLabel: 'Mengerti',
            hideCancel: true
          });
          return;
        }
      }
    }

    setComplaints((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const updatedTimeline = [
            ...(c.timeline || []),
            {
              time: formatDateTime(new Date()),
              actor: 'Super Admin Helpdesk',
              status: payload.status_label,
              notes: payload.status === 'rejected' ? `Alasan penolakan: ${payload.rejection_reason}` : payload.admin_notes
            }
          ];

          return {
            ...c,
            status: payload.status,
            status_label: payload.status_label,
            is_emergency: payload.is_emergency !== undefined ? payload.is_emergency : c.is_emergency,
            rejection_reason: payload.rejection_reason || null,
            department: payload.department_name ? { name: payload.department_name, code: c.department?.code || '' } : c.department,
            timeline: updatedTimeline
          };
        }
        return c;
      })
    );
  };

  // Handler: Update Progres Lapangan
  const handleUpdateProgress = (id, payload) => {
    const target = complaints.find((c) => c.id === id);
    if (target && target.ticket_code) {
      api.updateComplaintProgress(target.ticket_code, payload).catch((err) => {
        console.warn('API progress failed:', err);
      });
    }

    setComplaints((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const updatedTimeline = [
            ...(c.timeline || []),
            {
              time: formatDateTime(new Date()),
              actor: 'Petugas Lapangan',
              status: payload.status_label,
              notes: payload.notes,
              proof_photo: payload.proof_image || null
            }
          ];

          return {
            ...c,
            status: payload.status,
            status_label: payload.status_label,
            after_image: payload.proof_image || c.after_image,
            timeline: updatedTimeline
          };
        }
        return c;
      })
    );
  };

  // Handler: Hapus Pengaduan (dengan Popup Konfirmasi UI/UX)
  const handleDeleteComplaint = (id) => {
    const target = complaints.find((c) => c.id === id);
    openConfirmModal({
      variant: 'danger',
      icon: Trash2,
      badgeLabel: 'Hapus Pengaduan',
      title: 'Hapus Data Pengaduan?',
      description: 'Laporan pengaduan ini akan dinonaktifkan dari daftar aktif menggunakan soft delete dan tetap tersimpan di arsip database.',
      details: target
        ? [
            { label: 'Kode Tiket', value: target.ticket_code, mono: true },
            { label: 'Judul Aduan', value: target.title },
            { label: 'Lokasi', value: target.location_name }
          ]
        : [],
      warningText: 'Data tidak dihapus permanen (soft delete), namun tidak akan tampil lagi di halaman publik maupun daftar pengaduan aktif.',
      confirmLabel: 'Ya, Hapus Laporan',
      onConfirm: async () => {
        if (target && target.ticket_code) {
          try {
            await api.deleteComplaint(target.ticket_code);
          } catch (err) {
            console.warn('API delete complaint error:', err);
          }
        }
        setComplaints((prev) => prev.filter((c) => c.id !== id));
      }
    });
  };

  // Tab Titles Map
  const getTabTitle = () => {
    switch (currentTab) {
      case 'verification_queue': return { title: 'Antrean Verifikasi Pengaduan', sub: 'Triage, validasi bukti foto, dan disposisi OPD laporan warga Kabupaten Sumedang' };
      case 'complaints': return { title: 'Daftar Manajemen Pengaduan', sub: 'Monitoring status pengaduan, disposisi dinas, dan validasi kelayakan laporan' };
      case 'disasters': return { title: 'Pusat Komando Tanggap Bencana', sub: 'Pemantauan kejadian darurat siaga 1 dan koordinasi posko BPBD daerah' };
      case 'departments': return { title: 'Master Data Dinas & OPD', sub: 'Direktori instansi pelaksana teknis, target SLA, petugas lapangan, dan beban kasus' };
      case 'categories': return { title: 'Master Kategori Pengaduan', sub: 'Klasifikasi bidang masalah, prioritas, target SLA, rute OPD, dan rating CSAT' };
      case 'users': return { title: 'Manajemen Pengguna & Hak Akses', sub: 'Kelola akun administrator, petugas lapangan OPD, jabatan, status aktif, dan verifikasi NIK warga' };
      case 'regions': return { title: 'Master Data Sebaran Wilayah', sub: 'Hierarki 5 Kluster Wilayah, 26 Kecamatan (Kemendagri & Centroid), dan 277 Desa/Kelurahan' };
      case 'reports': return { title: 'Rekapitulasi Laporan Berkala', sub: 'Download dan cetak lembar pertanggungjawaban untuk pimpinan daerah' };
      case 'analytics_trends': return { title: 'Pipeline Tiket & Kepatuhan SLA', sub: 'Tahapan proses dari laporan masuk hingga penyelesaian dan batas durasi respon' };
      case 'analytics_regions': return { title: 'Sebaran Wilayah Kabupaten Sumedang', sub: 'Pemetaan konsentrasi pengaduan masyarakat di 26 kecamatan Kabupaten Sumedang' };
      case 'analytics_opd': return { title: 'Kinerja Beban Kerja Seluruh OPD', sub: 'Evaluasi kecepatan respon, beban kasus, dan kepatuhan target SLA instansi pelaksana' };
      case 'analytics_csat': return { title: 'Kategori Masalah & Kepuasan Publik', sub: 'Distribusi aduan per bidang dan evaluasi rating kepuasan masyarakat (CSAT)' };
      case 'overview':
      default:
        return { title: 'Ringkasan Eksekutif Pusat Kendali', sub: 'Ringkasan KPI utama laporan masyarakat dan monitoring waktu penanganan' };
    }
  };

  const handleTabChange = (newTab, customStatus, customUrgency) => {
    const targetStatus = customStatus !== undefined
      ? customStatus
      : (newTab === 'complaints' ? complaintFilterStatus : 'all');
    const targetUrgency = customUrgency !== undefined
      ? customUrgency
      : (newTab === 'complaints' ? complaintFilterUrgency : 'all');

    setCurrentTab(newTab);
    if (customStatus !== undefined) {
      setComplaintFilterStatus(customStatus);
    }
    if (customUrgency !== undefined) {
      setComplaintFilterUrgency(customUrgency);
    }

    const newUrl = getUrlForTab(newTab, targetStatus, targetUrgency);
    if (typeof window !== 'undefined' && (window.location.pathname + window.location.search) !== newUrl) {
      window.history.pushState({ tab: newTab, status: targetStatus, urgency: targetUrgency }, '', newUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSetComplaintFilterStatus = (newStatus) => {
    setComplaintFilterStatus(newStatus);
    if (currentTab === 'complaints') {
      const newUrl = getUrlForTab('complaints', newStatus, complaintFilterUrgency);
      if (typeof window !== 'undefined' && (window.location.pathname + window.location.search) !== newUrl) {
        window.history.pushState({ tab: 'complaints', status: newStatus, urgency: complaintFilterUrgency }, '', newUrl);
      }
    }
  };

  const handleSetComplaintFilterUrgency = (newUrgency) => {
    setComplaintFilterUrgency(newUrgency);
    if (currentTab === 'complaints') {
      const newUrl = getUrlForTab('complaints', complaintFilterStatus, newUrgency);
      if (typeof window !== 'undefined' && (window.location.pathname + window.location.search) !== newUrl) {
        window.history.pushState({ tab: 'complaints', status: complaintFilterStatus, urgency: newUrgency }, '', newUrl);
      }
    }
  };

  const handleSelectCategorySubPage = (subPage) => {
    setCurrentTab('categories');
    setCategorySubPage(subPage);
    const urlMap = {
      categories: '/admin/categories',
      classifications: '/admin/categories/classifications',
      urgency_levels: '/admin/categories/priorities',
      rejection_reasons: '/admin/categories/rejection-reasons'
    };
    const nextUrl = urlMap[subPage] || '/admin/categories';
    if (typeof window !== 'undefined' && window.location.pathname !== nextUrl) {
      window.history.pushState({ tab: 'categories', catPage: subPage }, '', nextUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Sidebar Open / Collapsed State (Persisted in localStorage)
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sipemas_admin_sidebar_open');
      if (saved !== null) {
        return saved === 'true';
      }
      return window.innerWidth >= 1024;
    }
    return true;
  });

  const toggleSidebar = () => {
    setIsSidebarOpen(prev => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('sipemas_admin_sidebar_open', String(next));
      }
      return next;
    });
  };

  const { title, sub } = getTabTitle();

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark bg-gray-950 text-gray-100' : 'bg-gray-50/70 text-gray-800'} flex flex-col md:flex-row antialiased font-sans transition-colors duration-200 overflow-x-clip`}>

      {/* Sidebar Admin Collapsible */}
      <AdminSidebar
        isCollapsed={!isSidebarOpen}
        onToggleCollapse={toggleSidebar}
        currentTab={currentTab}
        setCurrentTab={handleTabChange}
        categorySubPage={categorySubPage}
        onSelectCategorySubPage={handleSelectCategorySubPage}
        pendingCount={pendingCount}
        onBackToPublic={requestBackToPublic}
        onLogout={requestLogout}
        currentUser={currentUser}
      />

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col min-w-0 w-full min-h-screen transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'md:ml-64' : 'md:ml-[68px]'
      }`}>

        {/* Header */}
        <AdminHeader
          title={title}
          subtitle={sub}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          theme={theme}
          toggleTheme={toggleTheme}
          onOpenNotifications={() => setIsNotificationOpen(true)}
          unreadNotificationsCount={unreadNotificationsCount}
          onToggleSidebar={toggleSidebar}
          isSidebarOpen={isSidebarOpen}
        />

        {/* Tab Body with Smooth Transition */}
        <main className="p-6 sm:p-8 flex-1">
          {/* Tombol Simulasi Aduan Masuk untuk Antrean & Pengaduan */}
          {['complaints', 'verification_queue'].includes(currentTab) && (
            <div className="flex justify-end mb-6">
              <button
                onClick={requestSimulateComplaint}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold transition-all cursor-pointer shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
              >
                <Bell className="w-3.5 h-3.5 text-amber-600 animate-bounce" />
                <span>Simulasikan Aduan Masuk (Uji Suara & Notifikasi)</span>
              </button>
            </div>
          )}

          <div key={currentTab} className="tab-transition">
            {currentTab === 'overview' && (
              <AdminOverview
                complaints={complaints}
                departments={departments}
                onSelectComplaint={(item) => setSelectedDetailComplaint(item)}
                onOpenVerifyModal={(item) => setSelectedVerifyComplaint(item)}
                onOpenProgressModal={(item) => setSelectedProgressComplaint(item)}
                onSwitchTab={handleTabChange}
              />
            )}

            {currentTab === 'verification_queue' && (
              <AdminVerificationQueue
                complaints={complaints}
                regions={regions}
                onSelectComplaint={(item) => setSelectedDetailComplaint(item)}
                onOpenVerifyModal={(item) => setSelectedVerifyComplaint(item)}
                onRejectComplaint={handleRejectComplaint}
                onSimulateComplaint={requestSimulateComplaint}
                onSwitchTab={handleTabChange}
              />
            )}

            {currentTab === 'analytics_trends' && (
              <AdminAnalyticsTrends
                complaints={complaints}
                onFilterByUrgency={(urgencyCode) => handleTabChange('complaints', 'all', urgencyCode)}
                onSelectComplaint={(ticketCode) => {
                  const found = complaints.find((c) => c.ticket_code === ticketCode);
                  if (found) {
                    setSelectedDetailComplaint(found);
                  } else {
                    handleTabChange('complaints', 'all', 'all');
                  }
                }}
                onWarningSent={() => fetchNotifications(true)}
              />
            )}

            {currentTab === 'analytics_regions' && (
              <AdminAnalyticsRegions onSwitchTab={handleTabChange} />
            )}

            {currentTab === 'analytics_opd' && (
              <AdminAnalyticsOPD departments={departments} onSwitchTab={handleTabChange} />
            )}

            {currentTab === 'analytics_csat' && (
              <AdminAnalyticsCSAT onSwitchTab={handleTabChange} />
            )}

            {currentTab === 'complaints' && (
              <AdminComplaintsManager
                complaints={complaints}
                categories={categories}
                isLoading={isLoadingComplaints}
                filterStatus={complaintFilterStatus}
                setFilterStatus={handleSetComplaintFilterStatus}
                filterUrgency={complaintFilterUrgency}
                setFilterUrgency={handleSetComplaintFilterUrgency}
                onSelectComplaint={(item) => setSelectedDetailComplaint(item)}
                onOpenVerifyModal={(item) => setSelectedVerifyComplaint(item)}
                onOpenProgressModal={(item) => setSelectedProgressComplaint(item)}
                onDeleteComplaint={handleDeleteComplaint}
              />
            )}

            {currentTab === 'disasters' && (
              <AdminDisasterCenter
                complaints={complaints}
                onSelectComplaint={(item) => setSelectedDetailComplaint(item)}
                onOpenProgressModal={(item) => setSelectedProgressComplaint(item)}
              />
            )}

            {currentTab === 'departments' && (
              <AdminDepartmentsManager
                departments={departments}
                isLoading={isLoadingDepartments}
                initialPage={initialRoute.deptPage || 'dinas'}
                onAddDepartment={handleAddDepartment}
                onUpdateDepartment={handleUpdateDepartment}
                onDeleteDepartment={handleDeleteDepartment}
                onSwitchTab={handleTabChange}
              />
            )}

            {currentTab === 'categories' && (
              <AdminCategoriesManager
                categories={categories}
                isLoading={isLoadingCategories}
                setCategories={setCategories}
                departments={departments}
                activeSubPage={categorySubPage}
                onSelectSubPage={handleSelectCategorySubPage}
                onAddCategory={handleAddCategory}
                onUpdateCategory={handleUpdateCategory}
                onDeleteCategory={handleDeleteCategory}
                onSwitchTab={handleTabChange}
              />
            )}

            {currentTab === 'users' && (
              <AdminUsersManager
                departments={departments}
                onSwitchTab={handleTabChange}
              />
            )}

            {currentTab === 'regions' && (
              <AdminRegionsManager
                onRegionsChanged={setRegions}
                onSwitchTab={handleTabChange}
              />
            )}

            {currentTab === 'reports' && (
              <AdminReportsExport
                complaints={complaints}
                departments={departments}
              />
            )}
          </div>
        </main>

      </div>

      {/* Modals */}
      <AdminVerifyModal
        complaint={selectedVerifyComplaint}
        departments={departments}
        isOpen={Boolean(selectedVerifyComplaint)}
        onClose={() => setSelectedVerifyComplaint(null)}
        onVerify={handleVerifyComplaint}
      />

      <AdminUpdateProgressModal
        complaint={selectedProgressComplaint}
        isOpen={Boolean(selectedProgressComplaint)}
        onClose={() => setSelectedProgressComplaint(null)}
        onUpdateProgress={handleUpdateProgress}
      />

      <ComplaintDetailModal
        complaint={selectedDetailComplaint}
        onClose={() => setSelectedDetailComplaint(null)}
        onToggleSupport={() => {}}
        isSupported={false}
      />

      <ConfirmActionModal
        isOpen={Boolean(confirmModal)}
        onClose={closeConfirmModal}
        onConfirm={executeConfirmAction}
        isLoading={isConfirmLoading}
        variant={confirmModal?.variant || 'info'}
        icon={confirmModal?.icon}
        badgeLabel={confirmModal?.badgeLabel}
        title={confirmModal?.title}
        description={confirmModal?.description}
        details={confirmModal?.details}
        warningText={confirmModal?.warningText}
        confirmLabel={confirmModal?.confirmLabel}
        cancelLabel={confirmModal?.cancelLabel}
        hideCancel={confirmModal?.hideCancel}
      />

      {/* Sidebar Kanan: Pusat Notifikasi Web */}
      <AdminNotificationDrawer
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
        notifications={notifications}
        setNotifications={setNotifications}
        onRefresh={fetchNotifications}
        onNavigateTab={handleTabChange}
        onSelectComplaintByTicket={(ticketCode) => {
          const found = complaints.find(c => c.ticket_code === ticketCode);
          if (found) {
            setSelectedDetailComplaint(found);
          } else {
            setCurrentTab('complaints');
          }
        }}
      />

      {/* Real-Time Toast Notification Popup */}
      {newComplaintToast && (
        <div className="fixed top-20 right-6 z-50 max-w-sm w-full bg-white dark:bg-gray-900 border-2 border-amber-400 dark:border-amber-500 rounded-2xl shadow-2xl p-4 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              newComplaintToast.is_emergency
                ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-600 animate-pulse'
                : 'bg-amber-100 dark:bg-amber-950/70 text-amber-600'
            }`}>
              {newComplaintToast.is_emergency ? (
                <Flame className="w-5 h-5" />
              ) : (
                <Bell className="w-5 h-5" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  {newComplaintToast.is_emergency ? '🚨 Siaga Darurat Bencana!' : '📢 Pengaduan Baru Masuk!'}
                </span>
                <button
                  onClick={() => setNewComplaintToast(null)}
                  className="text-gray-400 hover:text-gray-600 cursor-pointer p-0.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="font-mono text-[11px] font-bold text-gray-500 mt-0.5">
                {newComplaintToast.ticket_code}
              </div>

              <h4 className="text-xs font-bold text-gray-900 dark:text-white line-clamp-1 mt-0.5">
                {newComplaintToast.title}
              </h4>

              <p className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-1 mt-0.5 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-teal-600 shrink-0" />
                <span>{newComplaintToast.location_name}</span>
              </p>

              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={() => {
                    handleTabChange('verification_queue');
                    setNewComplaintToast(null);
                  }}
                  className="w-full py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs"
                >
                  <span>Verifikasi Sekarang</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
