import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  MapPin,
  Plus,
  Trash2,
  Pencil,
  Search,
  X,
  AlertCircle,
  CheckCircle2,
  Power,
  Globe2,
  Layers,
  Home,
  ArrowUpRight,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  Compass
} from 'lucide-react';
import api from '../../services/api';
import ConfirmActionModal from '../../components/ui/ConfirmActionModal';
import TableSkeleton from '../../components/ui/TableSkeleton';
import { formatDateDMY, formatDateTime } from '../../utils/timeline';
import { ClusterFormModal, DistrictFormModal, VillageFormModal } from './regions/RegionFormModals';

const VILLAGES_PER_PAGE = 20;

export default function AdminRegionsManager({ onSwitchTab, onRegionsChanged }) {
  const [activeSubTab, setActiveSubTab] = useState('clusters'); // 'clusters' | 'districts' | 'villages'

  // Data States
  const [clusters, setClusters] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);

  // Filters - Tab 1: Kluster
  const [clusterSearch, setClusterSearch] = useState('');
  const [clusterStatus, setClusterStatus] = useState('all');

  // Filters - Tab 2: Kecamatan
  const [districtSearch, setDistrictSearch] = useState('');
  const [districtClusterFilter, setDistrictClusterFilter] = useState('all');
  const [districtStatus, setDistrictStatus] = useState('all');

  // Filters - Tab 3: Desa/Kelurahan
  const [villageSearch, setVillageSearch] = useState('');
  const [villageDistrictFilter, setVillageDistrictFilter] = useState('all');
  const [villageTypeFilter, setVillageTypeFilter] = useState('all');
  const [villagePage, setVillagePage] = useState(1);

  // Form Modal State: { entity: 'cluster'|'district'|'village', mode: 'create'|'edit', item: null|obj }
  const [formModal, setFormModal] = useState(null);

  // Confirmation & Safeguard Modal States
  const [confirmState, setConfirmState] = useState(null);
  const [alertMessage, setAlertMessage] = useState(null);

  const showAlert = (text, type = 'success') => {
    setAlertMessage({ text, type });
    setTimeout(() => setAlertMessage(null), 4500);
  };

  const loadAllRegionalData = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setIsLoading(true);
    try {
      const [clustersData, districtsData, villagesData] = await Promise.all([
        api.getAdminRegionClusters(),
        api.getAdminDistricts(),
        api.getAdminVillages()
      ]);
      const safeClusters = Array.isArray(clustersData) ? clustersData : [];
      const safeDistricts = Array.isArray(districtsData) ? districtsData : [];
      const safeVillages = Array.isArray(villagesData) ? villagesData : [];

      setClusters(safeClusters);
      setDistricts(safeDistricts);
      setVillages(safeVillages);
      if (onRegionsChanged) onRegionsChanged(safeDistricts);
    } catch (err) {
      showAlert(err?.message || 'Gagal memuat data master wilayah dari server.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [onRegionsChanged]);

  useEffect(() => {
    loadAllRegionalData(true);
  }, [loadAllRegionalData]);

  // Reset pagination when village filters change
  useEffect(() => {
    setVillagePage(1);
  }, [villageSearch, villageDistrictFilter, villageTypeFilter]);

  // =========================================================================
  // FILTERED LISTS
  // =========================================================================
  const filteredClusters = useMemo(() => {
    const q = clusterSearch.trim().toLowerCase();
    return clusters.filter((c) => {
      const matchSearch =
        !q ||
        c.name?.toLowerCase().includes(q) ||
        c.subtitle?.toLowerCase().includes(q) ||
        (c.district_names || []).some((dn) => dn.toLowerCase().includes(q));
      const matchStatus =
        clusterStatus === 'all' ||
        (clusterStatus === 'active' ? c.is_active : !c.is_active);
      return matchSearch && matchStatus;
    });
  }, [clusters, clusterSearch, clusterStatus]);

  const filteredDistricts = useMemo(() => {
    const q = districtSearch.trim().toLowerCase();
    return districts.filter((d) => {
      const matchSearch =
        !q ||
        d.name?.toLowerCase().includes(q) ||
        d.kemendagri_code?.toLowerCase().includes(q) ||
        d.cluster_name?.toLowerCase().includes(q);
      const matchCluster =
        districtClusterFilter === 'all' ||
        String(d.region_cluster_id) === String(districtClusterFilter);
      const matchStatus =
        districtStatus === 'all' ||
        (districtStatus === 'active' ? d.is_active : !d.is_active);
      return matchSearch && matchCluster && matchStatus;
    });
  }, [districts, districtSearch, districtClusterFilter, districtStatus]);

  const filteredVillages = useMemo(() => {
    const q = villageSearch.trim().toLowerCase();
    return villages.filter((v) => {
      const matchSearch =
        !q ||
        v.name?.toLowerCase().includes(q) ||
        v.kemendagri_code?.toLowerCase().includes(q) ||
        v.postal_code?.toLowerCase().includes(q) ||
        v.district_name?.toLowerCase().includes(q) ||
        v.cluster_name?.toLowerCase().includes(q);
      const matchDistrict =
        villageDistrictFilter === 'all' ||
        String(v.district_id) === String(villageDistrictFilter);
      const matchType =
        villageTypeFilter === 'all' || v.type === villageTypeFilter;
      return matchSearch && matchDistrict && matchType;
    });
  }, [villages, villageSearch, villageDistrictFilter, villageTypeFilter]);

  const totalVillagePages = Math.max(1, Math.ceil(filteredVillages.length / VILLAGES_PER_PAGE));
  const paginatedVillages = useMemo(() => {
    const start = (villagePage - 1) * VILLAGES_PER_PAGE;
    return filteredVillages.slice(start, start + VILLAGES_PER_PAGE);
  }, [filteredVillages, villagePage]);

  // =========================================================================
  // SUMMARY COUNTS
  // =========================================================================
  const activeClustersCount = clusters.filter((c) => c.is_active).length;
  const activeDistrictsCount = districts.filter((d) => d.is_active).length;
  const desaCount = villages.filter((v) => v.type === 'Desa').length;
  const kelurahanCount = villages.filter((v) => v.type === 'Kelurahan').length;

  // =========================================================================
  // HANDLERS: SUBMIT / TOGGLE / DELETE (ALL WITH CONFIRMATION & SAFEGUARD)
  // =========================================================================
  const extractApiError = (err) => {
    if (err?.data?.errors) {
      const first = Object.values(err.data.errors)[0];
      if (Array.isArray(first) && first[0]) return first[0];
    }
    return err?.message || 'Terjadi kesalahan saat memproses data.';
  };

  const handleRequestSubmit = (entity, mode, item, payload) => {
    const entityLabel =
      entity === 'cluster' ? 'Kluster Wilayah' : entity === 'district' ? 'Kecamatan' : 'Desa/Kelurahan';

    const details =
      entity === 'cluster'
        ? [
            { label: 'Nama Kluster', value: payload.name },
            { label: 'Sub-judul', value: payload.subtitle || '-' },
            { label: 'Kecamatan Ditugaskan', value: `${payload.district_ids?.length || 0} Kecamatan` },
            { label: 'Status', value: payload.is_active ? 'Aktif' : 'Non-aktif' }
          ]
        : entity === 'district'
        ? [
            { label: 'Kode Kemendagri', value: payload.kemendagri_code, mono: true },
            { label: 'Nama Kecamatan', value: `Kec. ${payload.name}` },
            { label: 'Kluster Wilayah', value: payload.cluster_name || '-' },
            {
              label: 'Koordinat Centroid',
              value:
                payload.latitude !== null && payload.longitude !== null
                  ? `${payload.latitude}, ${payload.longitude}`
                  : 'Belum ditentukan',
              mono: true
            }
          ]
        : [
            { label: 'Kode Kemendagri', value: payload.kemendagri_code, mono: true },
            { label: 'Nama Wilayah', value: `${payload.type} ${payload.name}` },
            { label: 'Kecamatan', value: `Kec. ${payload.district_name || '-'}` },
            { label: 'Kode Pos', value: payload.postal_code || '-', mono: true }
          ];

    setConfirmState({
      variant: mode === 'create' ? 'success' : 'info',
      icon: mode === 'create' ? Plus : Pencil,
      badgeLabel: `${mode === 'create' ? 'Tambah' : 'Perbarui'} ${entityLabel}`,
      title: mode === 'create' ? `Simpan ${entityLabel} Baru?` : `Simpan Perubahan ${entityLabel}?`,
      description:
        entity === 'cluster'
          ? 'Perubahan kluster & pemetaan kecamatan akan langsung memperbarui halaman Analitik Sebaran Wilayah.'
          : entity === 'district'
          ? 'Data kecamatan & koordinat centroid akan tersinkronisasi dengan Sebaran Wilayah, Filter Verifikasi, dan Formulir Pengaduan.'
          : 'Data desa/kelurahan ini akan langsung tersedia sebagai pilihan lokasi detail pada Formulir Pengaduan Warga.',
      details,
      confirmLabel: mode === 'create' ? `Ya, Simpan ${entityLabel}` : 'Ya, Perbarui Data',
      onConfirm: async () => {
        setIsMutating(true);
        try {
          if (entity === 'cluster') {
            if (mode === 'create') {
              await api.createAdminRegionCluster(payload);
              showAlert(`Kluster "${payload.name}" berhasil ditambahkan!`);
            } else {
              await api.updateAdminRegionCluster(item.id, payload);
              showAlert(`Kluster "${payload.name}" berhasil diperbarui!`);
            }
          } else if (entity === 'district') {
            if (mode === 'create') {
              await api.createAdminDistrict(payload);
              showAlert(`Kecamatan ${payload.name} berhasil ditambahkan!`);
            } else {
              await api.updateAdminDistrict(item.id, payload);
              showAlert(`Kecamatan ${payload.name} berhasil diperbarui!`);
            }
          } else {
            if (mode === 'create') {
              await api.createAdminVillage(payload);
              showAlert(`${payload.type} ${payload.name} berhasil ditambahkan!`);
            } else {
              await api.updateAdminVillage(item.id, payload);
              showAlert(`${payload.type} ${payload.name} berhasil diperbarui!`);
            }
          }
          setFormModal(null);
          setConfirmState(null);
          await loadAllRegionalData(false);
        } catch (err) {
          setConfirmState(null);
          showAlert(extractApiError(err), 'error');
        } finally {
          setIsMutating(false);
        }
      }
    });
  };

  const handleRequestToggleStatus = (entity, item) => {
    const entityLabel =
      entity === 'cluster' ? 'Kluster Wilayah' : entity === 'district' ? 'Kecamatan' : item.type || 'Desa/Kelurahan';
    const nextActive = !item.is_active;

    setConfirmState({
      variant: nextActive ? 'success' : 'warning',
      icon: Power,
      badgeLabel: `Ubah Status ${entityLabel}`,
      title: nextActive ? `Aktifkan ${entityLabel}?` : `Nonaktifkan ${entityLabel}?`,
      description: nextActive
        ? `${entityLabel} ini akan kembali aktif dan tampil pada filter, analitik, serta formulir pengaduan warga.`
        : `${entityLabel} ini tidak akan dihapus dari riwayat data, namun disembunyikan dari daftar aktif.`,
      details: [
        { label: entityLabel, value: item.name },
        { label: 'Perubahan Status', value: nextActive ? 'Non-aktif → Aktif' : 'Aktif → Non-aktif' }
      ],
      confirmLabel: nextActive ? 'Ya, Aktifkan' : 'Ya, Nonaktifkan',
      onConfirm: async () => {
        setIsMutating(true);
        try {
          if (entity === 'cluster') {
            await api.updateAdminRegionCluster(item.id, { is_active: nextActive });
          } else if (entity === 'district') {
            await api.updateAdminDistrict(item.id, { is_active: nextActive });
          } else {
            await api.updateAdminVillage(item.id, { is_active: nextActive });
          }
          showAlert(`Status ${entityLabel} "${item.name}" diubah menjadi ${nextActive ? 'Aktif' : 'Non-aktif'}.`);
          setConfirmState(null);
          await loadAllRegionalData(false);
        } catch (err) {
          setConfirmState(null);
          showAlert(extractApiError(err), 'error');
        } finally {
          setIsMutating(false);
        }
      }
    });
  };

  const handleRequestDelete = (entity, item) => {
    // PROTEKSI HAPUS (SAFEGUARD) DI SISI UI + BACKEND
    if (entity === 'cluster' && Number(item.districts_count) > 0) {
      setConfirmState({
        variant: 'warning',
        icon: ShieldAlert,
        badgeLabel: 'Proteksi Hapus (Safeguard)',
        title: `Kluster "${item.name}" Tidak Dapat Dihapus`,
        description: `Kluster ini masih menaungi ${item.districts_count} kecamatan. Pindahkan seluruh kecamatan ke kluster lain terlebih dahulu melalui menu Edit (Bulk Assign), atau nonaktifkan status kluster ini.`,
        details: [
          { label: 'Kluster', value: item.name },
          { label: 'Kecamatan Tercakup', value: `${item.districts_count} Kecamatan` },
          { label: 'Total Aduan Masuk', value: `${item.total_complaints || 0} Laporan` }
        ],
        warningText: 'Penghapusan kluster yang masih memiliki kecamatan diblokir otomatis demi menjaga integritas data Sebaran Wilayah.',
        confirmLabel: item.is_active ? 'Nonaktifkan Kluster Saja' : 'Mengerti',
        cancelLabel: 'Tutup',
        hideCancel: !item.is_active,
        onConfirm: item.is_active
          ? async () => {
              setIsMutating(true);
              try {
                await api.updateAdminRegionCluster(item.id, { is_active: false });
                showAlert(`Kluster "${item.name}" berhasil dinonaktifkan.`);
                setConfirmState(null);
                await loadAllRegionalData(false);
              } catch (err) {
                setConfirmState(null);
                showAlert(extractApiError(err), 'error');
              } finally {
                setIsMutating(false);
              }
            }
          : () => setConfirmState(null)
      });
      return;
    }

    if (entity === 'district' && (Number(item.total_complaints) > 0 || Number(item.villages_count) > 0)) {
      const hasComplaints = Number(item.total_complaints) > 0;
      setConfirmState({
        variant: 'warning',
        icon: ShieldAlert,
        badgeLabel: 'Proteksi Hapus (Safeguard)',
        title: `Kecamatan "${item.name}" Tidak Dapat Dihapus`,
        description: hasComplaints
          ? `Kecamatan ini sudah memiliki ${item.total_complaints} laporan pengaduan yang terhubung. Silakan nonaktifkan statusnya sebagai gantinya agar riwayat aduan tetap utuh.`
          : `Kecamatan ini masih memiliki ${item.villages_count} desa/kelurahan di dalamnya. Pindahkan atau hapus desa/kelurahan terlebih dahulu, atau nonaktifkan status kecamatan ini.`,
        details: [
          { label: 'Kode Kemendagri', value: item.kemendagri_code, mono: true },
          { label: 'Kecamatan', value: `Kec. ${item.name}` },
          { label: 'Desa / Kelurahan', value: `${item.villages_count || 0} Wilayah` },
          { label: 'Aduan Terhubung', value: `${item.total_complaints || 0} Laporan` }
        ],
        warningText: 'Data wilayah yang terhubung dengan pengaduan atau desa aktif dilindungi oleh Safeguard sistem.',
        confirmLabel: item.is_active ? 'Nonaktifkan Kecamatan Saja' : 'Mengerti',
        cancelLabel: 'Tutup',
        hideCancel: !item.is_active,
        onConfirm: item.is_active
          ? async () => {
              setIsMutating(true);
              try {
                await api.updateAdminDistrict(item.id, { is_active: false });
                showAlert(`Kecamatan "${item.name}" berhasil dinonaktifkan.`);
                setConfirmState(null);
                await loadAllRegionalData(false);
              } catch (err) {
                setConfirmState(null);
                showAlert(extractApiError(err), 'error');
              } finally {
                setIsMutating(false);
              }
            }
          : () => setConfirmState(null)
      });
      return;
    }

    if (entity === 'village' && Number(item.complaints_count) > 0) {
      setConfirmState({
        variant: 'warning',
        icon: ShieldAlert,
        badgeLabel: 'Proteksi Hapus (Safeguard)',
        title: `${item.type} "${item.name}" Tidak Dapat Dihapus`,
        description: `${item.type} ini sudah terhubung dengan ${item.complaints_count} data pengaduan warga. Nonaktifkan statusnya jika tidak ingin ditampilkan lagi pada formulir pengaduan baru.`,
        details: [
          { label: 'Kode Kemendagri', value: item.kemendagri_code, mono: true },
          { label: 'Wilayah', value: `${item.type} ${item.name}` },
          { label: 'Aduan Terhubung', value: `${item.complaints_count} Laporan` }
        ],
        warningText: 'Desa/kelurahan yang sudah memiliki data pengaduan dilindungi Safeguard sistem.',
        confirmLabel: item.is_active ? 'Nonaktifkan Status Saja' : 'Mengerti',
        cancelLabel: 'Tutup',
        hideCancel: !item.is_active,
        onConfirm: item.is_active
          ? async () => {
              setIsMutating(true);
              try {
                await api.updateAdminVillage(item.id, { is_active: false });
                showAlert(`${item.type} "${item.name}" berhasil dinonaktifkan.`);
                setConfirmState(null);
                await loadAllRegionalData(false);
              } catch (err) {
                setConfirmState(null);
                showAlert(extractApiError(err), 'error');
              } finally {
                setIsMutating(false);
              }
            }
          : () => setConfirmState(null)
      });
      return;
    }

    // Jika lolos Safeguard -> Konfirmasi Soft Delete
    const entityLabel =
      entity === 'cluster' ? 'Kluster Wilayah' : entity === 'district' ? 'Kecamatan' : item.type || 'Desa/Kelurahan';

    setConfirmState({
      variant: 'danger',
      icon: Trash2,
      badgeLabel: `Hapus ${entityLabel}`,
      title: `Hapus ${entityLabel} "${item.name}"?`,
      description: `Data ${entityLabel.toLowerCase()} ini akan disembunyikan dari daftar aktif menggunakan soft delete (tetap tersimpan di arsip database).`,
      details: [
        { label: entityLabel, value: item.name },
        ...(item.kemendagri_code ? [{ label: 'Kode Kemendagri', value: item.kemendagri_code, mono: true }] : [])
      ],
      warningText: 'Data tidak dihapus permanen (soft delete), namun tidak lagi muncul pada daftar wilayah aktif.',
      confirmLabel: `Ya, Hapus ${entityLabel}`,
      onConfirm: async () => {
        setIsMutating(true);
        try {
          if (entity === 'cluster') {
            await api.deleteAdminRegionCluster(item.id);
          } else if (entity === 'district') {
            await api.deleteAdminDistrict(item.id);
          } else {
            await api.deleteAdminVillage(item.id);
          }
          showAlert(`${entityLabel} "${item.name}" berhasil dihapus (soft delete).`);
          setConfirmState(null);
          await loadAllRegionalData(false);
        } catch (err) {
          setConfirmState(null);
          showAlert(extractApiError(err), 'error');
        } finally {
          setIsMutating(false);
        }
      }
    });
  };

  const handleOpenAddForCurrentTab = () => {
    if (activeSubTab === 'clusters') {
      setFormModal({ entity: 'cluster', mode: 'create', item: null });
    } else if (activeSubTab === 'districts') {
      setFormModal({ entity: 'district', mode: 'create', item: null });
    } else {
      setFormModal({ entity: 'village', mode: 'create', item: null });
    }
  };

  const addButtonLabel =
    activeSubTab === 'clusters'
      ? 'Tambah Kluster'
      : activeSubTab === 'districts'
      ? 'Tambah Kecamatan'
      : 'Tambah Desa/Kelurahan';

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {alertMessage && (
        <div
          className={`fixed top-6 right-6 z-[120] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border max-w-md modal-panel-enter ${
            alertMessage.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/95 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
              : 'bg-emerald-50 dark:bg-emerald-950/95 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
          }`}
        >
          {alertMessage.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          )}
          <span className="text-xs font-bold leading-snug">{alertMessage.text}</span>
          <button
            onClick={() => setAlertMessage(null)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white ml-2 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Master Data Sebaran Wilayah Kabupaten Sumedang
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-gray-400 mt-0.5">
            Kelola hierarki Kluster Wilayah, Kecamatan (Kemendagri & Centroid), dan Desa/Kelurahan terintegrasi
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onSwitchTab && (
            <button
              type="button"
              onClick={() => onSwitchTab('analytics_regions')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-gray-200 bg-white dark:bg-gray-900 hover:bg-slate-50 dark:hover:bg-gray-800 border border-slate-200 dark:border-gray-700 shadow-2xs transition-colors cursor-pointer"
            >
              <Globe2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>Sebaran Wilayah</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenAddForCurrentTab}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 transition-all cursor-pointer hover:-translate-y-0.5 active:translate-y-0"
          >
            <Plus className="w-4 h-4" />
            <span>{addButtonLabel}</span>
          </button>
        </div>
      </div>

      {/* 3-Tab Switcher */}
      <div className="bg-white dark:bg-gray-900 p-1.5 rounded-2xl border border-slate-200/80 dark:border-gray-800 shadow-2xs flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setActiveSubTab('clusters')}
          className={`flex-1 min-w-[160px] px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeSubTab === 'clusters'
              ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-gray-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>1. Master Kluster Wilayah</span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
              activeSubTab === 'clusters'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300'
            }`}
          >
            {clusters.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('districts')}
          className={`flex-1 min-w-[160px] px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeSubTab === 'districts'
              ? 'bg-slate-900 dark:bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-gray-800'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>2. Master Kecamatan</span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
              activeSubTab === 'districts'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300'
            }`}
          >
            {districts.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('villages')}
          className={`flex-1 min-w-[160px] px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            activeSubTab === 'villages'
              ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-gray-800'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>3. Master Desa / Kelurahan</span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
              activeSubTab === 'villages'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300'
            }`}
          >
            {villages.length}
          </span>
        </button>
      </div>

      {/* =================================================================== */}
      {/* TAB 1: MASTER KLUSTER WILAYAH (region_clusters)                     */}
      {/* =================================================================== */}
      {activeSubTab === 'clusters' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/80 dark:border-gray-800 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={clusterSearch}
                onChange={(e) => setClusterSearch(e.target.value)}
                placeholder="Cari kluster, sub-judul, atau kecamatan..."
                className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-gray-800 p-1 rounded-xl text-xs font-semibold self-start sm:self-auto">
              {[
                { key: 'all', label: `Semua (${clusters.length})` },
                { key: 'active', label: `Aktif (${activeClustersCount})` },
                { key: 'inactive', label: `Non-aktif (${clusters.length - activeClustersCount})` }
              ].map((btn) => (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setClusterStatus(btn.key)}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    clusterStatus === btn.key
                      ? 'bg-white dark:bg-gray-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-gray-400 hover:text-slate-800 dark:hover:text-gray-200'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <TableSkeleton
              headers={['Nama Kluster', 'Sub-judul', 'Kecamatan Tercakup', 'Total Aduan Masuk', 'Status', 'Created', 'Updated', 'Aksi']}
              rows={5}
              label="Memuat master kluster wilayah..."
            />
          ) : filteredClusters.length === 0 ? (
            <div className="bg-white dark:bg-gray-900 rounded-3xl border border-dashed border-slate-200 dark:border-gray-800 p-12 text-center">
              <Layers className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">Tidak ada kluster wilayah</h4>
              <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">Ubah filter pencarian atau tambahkan kluster baru.</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-gray-800/80 border-b border-slate-200/70 dark:border-gray-700 text-slate-400 dark:text-gray-400 font-extrabold uppercase text-[10px]">
                    <tr>
                      <th className="py-3.5 px-6">Nama Kluster</th>
                      <th className="py-3.5 px-4">Sub-judul</th>
                      <th className="py-3.5 px-4">Kecamatan Tercakup</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Total Aduan Masuk</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Created / Updated</th>
                      <th className="py-3.5 px-6 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                    {filteredClusters.map((cluster) => (
                      <tr key={cluster.id} className="hover:bg-slate-50/60 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="py-3.5 px-6 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-3 h-3 rounded-full shrink-0 ring-2 ring-black/5"
                              style={{ backgroundColor: cluster.color || '#0ea5e9' }}
                            />
                            <span className="font-bold text-slate-900 dark:text-white text-sm">{cluster.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <span className="text-slate-600 dark:text-gray-300">{cluster.subtitle || '-'}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                setDistrictClusterFilter(String(cluster.id));
                                setActiveSubTab('districts');
                              }}
                              title="Lihat daftar kecamatan di kluster ini"
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border cursor-pointer transition-opacity hover:opacity-80"
                              style={{
                                backgroundColor: `${cluster.color || '#0ea5e9'}18`,
                                borderColor: `${cluster.color || '#0ea5e9'}45`,
                                color: cluster.color || '#0ea5e9'
                              }}
                            >
                              {cluster.districts_count || 0} Kecamatan
                            </button>
                            {cluster.district_names?.length > 0 && (
                              <span className="text-[10px] text-slate-400 dark:text-gray-500 line-clamp-1 max-w-[220px]">
                                {cluster.district_names.slice(0, 3).join(', ')}
                                {cluster.district_names.length > 3 ? ` +${cluster.district_names.length - 3}` : ''}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-slate-900 dark:text-white">{cluster.total_complaints || 0} Aduan</div>
                          <div className="text-[10px] text-slate-500 dark:text-gray-400">
                            <span className="text-amber-600 dark:text-amber-400 font-semibold">{cluster.active_complaints || 0} Aktif</span>
                            {' • '}
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{cluster.resolved_complaints || 0} Tuntas</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              cluster.is_active
                                ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400'
                            }`}
                          >
                            {cluster.is_active ? 'Aktif' : 'Non-aktif'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="space-y-0.5 text-[11px]">
                            <div className="text-slate-700 dark:text-gray-300 font-medium" title={formatDateTime(cluster.created_at)}>
                              <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Dibuat:</span>
                              <span className="font-mono">{cluster.created_at ? formatDateDMY(cluster.created_at) : '-'}</span>
                            </div>
                            <div className="text-slate-500 dark:text-gray-400" title={formatDateTime(cluster.updated_at)}>
                              <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Diubah:</span>
                              <span className="font-mono">{cluster.updated_at ? formatDateDMY(cluster.updated_at) : '-'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 justify-end">
                            <button
                              onClick={() => handleRequestToggleStatus('cluster', cluster)}
                              title={cluster.is_active ? 'Nonaktifkan Kluster' : 'Aktifkan Kluster'}
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setFormModal({ entity: 'cluster', mode: 'edit', item: cluster })}
                              title="Edit Kluster & Bulk Assign Kecamatan"
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleRequestDelete('cluster', cluster)}
                              title="Hapus Kluster"
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: MASTER KECAMATAN (districts)                                 */}
      {/* =================================================================== */}
      {activeSubTab === 'districts' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/80 dark:border-gray-800 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={districtSearch}
                  onChange={(e) => setDistrictSearch(e.target.value)}
                  placeholder="Cari kode Kemendagri atau kecamatan..."
                  className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <select
                value={districtClusterFilter}
                onChange={(e) => setDistrictClusterFilter(e.target.value)}
                className="px-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-gray-200 focus:outline-none cursor-pointer"
              >
                <option value="all">Semua Kluster Wilayah ({clusters.length})</option>
                {clusters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.districts_count || 0})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-gray-800 p-1 rounded-xl text-xs font-semibold self-start lg:self-auto">
              {[
                { key: 'all', label: `Semua (${districts.length})` },
                { key: 'active', label: `Aktif (${activeDistrictsCount})` },
                { key: 'inactive', label: `Non-aktif (${districts.length - activeDistrictsCount})` }
              ].map((btn) => (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setDistrictStatus(btn.key)}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    districtStatus === btn.key
                      ? 'bg-white dark:bg-gray-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-gray-400 hover:text-slate-800 dark:hover:text-gray-200'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <TableSkeleton
              headers={['Kode Kemendagri', 'Nama Kecamatan', 'Kluster Wilayah', 'Jumlah Desa/Kelurahan', 'Koordinat', 'Status', 'Created', 'Updated', 'Aksi']}
              rows={8}
              label="Memuat master 26 kecamatan..."
            />
          ) : filteredDistricts.length === 0 ? (
            <div className="bg-white dark:bg-gray-900 rounded-3xl border border-dashed border-slate-200 dark:border-gray-800 p-12 text-center">
              <MapPin className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">Tidak ada kecamatan yang cocok</h4>
              <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">Ubah filter kluster atau kata kunci pencarian.</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-gray-800/80 border-b border-slate-200/70 dark:border-gray-700 text-slate-400 dark:text-gray-400 font-extrabold uppercase text-[10px]">
                    <tr>
                      <th className="py-3.5 px-6 whitespace-nowrap">Kode Kemendagri</th>
                      <th className="py-3.5 px-4">Nama Kecamatan</th>
                      <th className="py-3.5 px-4">Kluster Wilayah</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Jumlah Desa/Kelurahan</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Koordinat</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Created / Updated</th>
                      <th className="py-3.5 px-6 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                    {filteredDistricts.map((dist) => (
                      <tr key={dist.id} className="hover:bg-slate-50/60 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="py-3.5 px-6 whitespace-nowrap">
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-300 border border-slate-200 dark:border-gray-700">
                            {dist.kemendagri_code}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-slate-900 dark:text-white text-sm">Kec. {dist.name}</div>
                          {Number(dist.total_complaints) > 0 && (
                            <div className="text-[10px] text-slate-400 dark:text-gray-500">
                              {dist.total_complaints} aduan tercatat
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                            style={{
                              backgroundColor: `${dist.cluster_color || '#0ea5e9'}15`,
                              borderColor: `${dist.cluster_color || '#0ea5e9'}40`,
                              color: dist.cluster_color || '#0ea5e9'
                            }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: dist.cluster_color || '#0ea5e9' }}
                            />
                            {dist.cluster_name}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setVillageDistrictFilter(String(dist.id));
                              setActiveSubTab('villages');
                            }}
                            title={`Lihat daftar desa/kelurahan di Kec. ${dist.name}`}
                            className="inline-flex items-center gap-1 font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 px-2.5 py-0.5 rounded-lg border border-indigo-200/70 dark:border-indigo-800/60 cursor-pointer transition-colors"
                          >
                            <span>{dist.villages_count || 0} Desa/Kel</span>
                          </button>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {dist.latitude !== null && dist.longitude !== null ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600 dark:text-gray-300">
                              <Compass className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
                              {Number(dist.latitude).toFixed(4)}, {Number(dist.longitude).toFixed(4)}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Belum diisi</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              dist.is_active
                                ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400'
                            }`}
                          >
                            {dist.is_active ? 'Aktif' : 'Non-aktif'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="space-y-0.5 text-[11px]">
                            <div className="text-slate-700 dark:text-gray-300 font-medium" title={formatDateTime(dist.created_at)}>
                              <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Dibuat:</span>
                              <span className="font-mono">{dist.created_at ? formatDateDMY(dist.created_at) : '-'}</span>
                            </div>
                            <div className="text-slate-500 dark:text-gray-400" title={formatDateTime(dist.updated_at)}>
                              <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Diubah:</span>
                              <span className="font-mono">{dist.updated_at ? formatDateDMY(dist.updated_at) : '-'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 justify-end">
                            <button
                              onClick={() => handleRequestToggleStatus('district', dist)}
                              title={dist.is_active ? 'Nonaktifkan Kecamatan' : 'Aktifkan Kecamatan'}
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setFormModal({ entity: 'district', mode: 'edit', item: dist })}
                              title="Ubah Kecamatan"
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleRequestDelete('district', dist)}
                              title="Hapus Kecamatan"
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: MASTER DESA / KELURAHAN (villages)                           */}
      {/* =================================================================== */}
      {activeSubTab === 'villages' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/80 dark:border-gray-800 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={villageSearch}
                  onChange={(e) => setVillageSearch(e.target.value)}
                  placeholder="Cari nama desa/kelurahan, kode Kemendagri, atau kode pos..."
                  className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <select
                value={villageDistrictFilter}
                onChange={(e) => setVillageDistrictFilter(e.target.value)}
                className="px-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-gray-200 focus:outline-none cursor-pointer"
              >
                <option value="all">Semua Kecamatan ({districts.length})</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    Kec. {d.name} ({d.villages_count || 0})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-gray-800 p-1 rounded-xl text-xs font-semibold self-start lg:self-auto">
              {[
                { key: 'all', label: `Semua (${villages.length})` },
                { key: 'Desa', label: `Desa (${desaCount})` },
                { key: 'Kelurahan', label: `Kelurahan (${kelurahanCount})` }
              ].map((btn) => (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setVillageTypeFilter(btn.key)}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    villageTypeFilter === btn.key
                      ? 'bg-white dark:bg-gray-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-gray-400 hover:text-slate-800 dark:hover:text-gray-200'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <TableSkeleton
              headers={['Kode Kemendagri', 'Nama Desa/Kelurahan', 'Jenis', 'Kecamatan', 'Kluster', 'Status', 'Created', 'Updated', 'Aksi']}
              rows={8}
              label="Memuat master 277 desa & kelurahan..."
            />
          ) : filteredVillages.length === 0 ? (
            <div className="bg-white dark:bg-gray-900 rounded-3xl border border-dashed border-slate-200 dark:border-gray-800 p-12 text-center">
              <Home className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">Tidak ada desa/kelurahan yang cocok</h4>
              <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">
                Coba ubah kata kunci pencarian atau filter kecamatan.
              </p>
              {(villageSearch || villageDistrictFilter !== 'all' || villageTypeFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setVillageSearch('');
                    setVillageDistrictFilter('all');
                    setVillageTypeFilter('all');
                  }}
                  className="mt-4 px-4 py-2 rounded-xl text-xs font-bold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-gray-800/80 border-b border-slate-200/70 dark:border-gray-700 text-slate-400 dark:text-gray-400 font-extrabold uppercase text-[10px]">
                    <tr>
                      <th className="py-3.5 px-6 whitespace-nowrap">Kode Kemendagri</th>
                      <th className="py-3.5 px-4">Nama Desa/Kelurahan</th>
                      <th className="py-3.5 px-4">Jenis</th>
                      <th className="py-3.5 px-4">Kecamatan</th>
                      <th className="py-3.5 px-4">Kluster</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Created / Updated</th>
                      <th className="py-3.5 px-6 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                    {paginatedVillages.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/60 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="py-3 px-6 whitespace-nowrap">
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-300 border border-slate-200 dark:border-gray-700">
                            {v.kemendagri_code}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-bold text-slate-900 dark:text-white">{v.name}</div>
                          {v.postal_code && (
                            <div className="text-[10px] text-slate-400 dark:text-gray-500 font-mono">
                              Kode Pos: {v.postal_code}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              v.type === 'Kelurahan'
                                ? 'bg-violet-100 dark:bg-violet-950/70 text-violet-800 dark:text-violet-300 border border-violet-200 dark:border-violet-800/60'
                                : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60'
                            }`}
                          >
                            {v.type}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-semibold text-slate-700 dark:text-gray-200">
                          Kec. {v.district_name}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border"
                            style={{
                              backgroundColor: `${v.cluster_color || '#0ea5e9'}15`,
                              borderColor: `${v.cluster_color || '#0ea5e9'}40`,
                              color: v.cluster_color || '#0ea5e9'
                            }}
                          >
                            {v.cluster_name}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              v.is_active
                                ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-gray-800 text-slate-500 dark:text-gray-400'
                            }`}
                          >
                            {v.is_active ? 'Aktif' : 'Non-aktif'}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="space-y-0.5 text-[11px]">
                            <div className="text-slate-700 dark:text-gray-300 font-medium" title={formatDateTime(v.created_at)}>
                              <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Dibuat:</span>
                              <span className="font-mono">{v.created_at ? formatDateDMY(v.created_at) : '-'}</span>
                            </div>
                            <div className="text-slate-500 dark:text-gray-400" title={formatDateTime(v.updated_at)}>
                              <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Diubah:</span>
                              <span className="font-mono">{v.updated_at ? formatDateDMY(v.updated_at) : '-'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 justify-end">
                            <button
                              onClick={() => handleRequestToggleStatus('village', v)}
                              title={v.is_active ? 'Nonaktifkan Wilayah' : 'Aktifkan Wilayah'}
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setFormModal({ entity: 'village', mode: 'edit', item: v })}
                              title="Ubah Desa/Kelurahan"
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleRequestDelete('village', v)}
                              title="Hapus Desa/Kelurahan"
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer untuk 277 Desa/Kelurahan */}
              <div className="px-6 py-3.5 border-t border-slate-100 dark:border-gray-800 bg-slate-50/60 dark:bg-gray-800/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <span className="text-slate-500 dark:text-gray-400 font-medium">
                  Menampilkan{' '}
                  <strong className="text-slate-800 dark:text-white">
                    {(villagePage - 1) * VILLAGES_PER_PAGE + 1}–{Math.min(villagePage * VILLAGES_PER_PAGE, filteredVillages.length)}
                  </strong>{' '}
                  dari <strong className="text-slate-800 dark:text-white">{filteredVillages.length}</strong> Desa/Kelurahan
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={villagePage <= 1}
                    onClick={() => setVillagePage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-700 text-slate-700 dark:text-gray-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Sebelumnya</span>
                  </button>
                  <span className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-gray-700 text-white font-bold font-mono">
                    {villagePage} / {totalVillagePages}
                  </span>
                  <button
                    type="button"
                    disabled={villagePage >= totalVillagePages}
                    onClick={() => setVillagePage((p) => Math.min(totalVillagePages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-700 text-slate-700 dark:text-gray-200 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* FORM MODALS */}
      <ClusterFormModal
        isOpen={formModal?.entity === 'cluster'}
        mode={formModal?.mode || 'create'}
        initialData={formModal?.item || null}
        allDistricts={districts}
        isSubmittingDisabled={Boolean(confirmState)}
        onClose={() => setFormModal(null)}
        onRequestSubmit={(payload) =>
          handleRequestSubmit('cluster', formModal?.mode || 'create', formModal?.item, payload)
        }
      />

      <DistrictFormModal
        isOpen={formModal?.entity === 'district'}
        mode={formModal?.mode || 'create'}
        initialData={formModal?.item || null}
        clusters={clusters}
        isSubmittingDisabled={Boolean(confirmState)}
        onClose={() => setFormModal(null)}
        onRequestSubmit={(payload) =>
          handleRequestSubmit('district', formModal?.mode || 'create', formModal?.item, payload)
        }
      />

      <VillageFormModal
        isOpen={formModal?.entity === 'village'}
        mode={formModal?.mode || 'create'}
        initialData={formModal?.item || null}
        districts={districts}
        defaultDistrictId={villageDistrictFilter}
        isSubmittingDisabled={Boolean(confirmState)}
        onClose={() => setFormModal(null)}
        onRequestSubmit={(payload) =>
          handleRequestSubmit('village', formModal?.mode || 'create', formModal?.item, payload)
        }
      />

      {/* UNIFIED CONFIRMATION & SAFEGUARD MODAL */}
      <ConfirmActionModal
        isOpen={Boolean(confirmState)}
        onClose={() => {
          if (!isMutating) setConfirmState(null);
        }}
        onConfirm={() => confirmState?.onConfirm?.()}
        isLoading={isMutating}
        variant={confirmState?.variant || 'info'}
        icon={confirmState?.icon}
        badgeLabel={confirmState?.badgeLabel}
        title={confirmState?.title}
        description={confirmState?.description}
        details={confirmState?.details || []}
        warningText={confirmState?.warningText}
        confirmLabel={confirmState?.confirmLabel}
        cancelLabel={confirmState?.cancelLabel}
        hideCancel={Boolean(confirmState?.hideCancel)}
      />
    </div>
  );
}
