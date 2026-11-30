import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Tags,
  Plus,
  CheckCircle2,
  Trash2,
  Pencil,
  Search,
  X,
  AlertCircle,
  Power,
  Flame,
  Shield,
  Layers,
  Building2,
  Timer,
  Star,
  ArrowUpRight,
  Ban
} from 'lucide-react';
import ConfirmActionModal from '../../components/ui/ConfirmActionModal';
import TableSkeleton from '../../components/ui/TableSkeleton';
import api from '../../services/api';
import { formatDateDMY, formatDateTime } from '../../utils/timeline';

const BADGE_COLOR_STYLES = {
  red: {
    label: 'Merah (Siaga / Darurat)',
    cls: 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
    dot: 'bg-rose-600'
  },
  amber: {
    label: 'Amber (Prioritas Tinggi)',
    cls: 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
    dot: 'bg-amber-500'
  },
  blue: {
    label: 'Biru (Standar Layanan)',
    cls: 'bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800/60',
    dot: 'bg-blue-600'
  },
  slate: {
    label: 'Abu-abu (Ringan / Pemeliharaan)',
    cls: 'bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-300 border-slate-200 dark:border-gray-700',
    dot: 'bg-slate-500'
  }
};

const StackedDates = ({ createdAt, updatedAt }) => (
  <div className="space-y-0.5 text-[11px]">
    <div className="text-slate-700 dark:text-gray-300 font-medium" title={formatDateTime(createdAt)}>
      <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Dibuat:</span>
      <span className="font-mono">{createdAt ? formatDateDMY(createdAt) : '-'}</span>
    </div>
    <div className="text-slate-500 dark:text-gray-400" title={formatDateTime(updatedAt)}>
      <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Diubah:</span>
      <span className="font-mono">{updatedAt ? formatDateDMY(updatedAt) : '-'}</span>
    </div>
  </div>
);

export default function AdminCategoriesManager({
  categories = [],
  isLoading = false,
  setCategories: parentSetCategories,
  departments = [],
  activeSubPage = 'categories',
  onDeleteCategory,
  onSwitchTab
}) {
  // Active Sub-Tab driven by Sidebar dropdown: 'categories' | 'classifications' | 'urgency_levels' | 'rejection_reasons'
  const [activeSubTab, setActiveSubTab] = useState(activeSubPage || 'categories');

  useEffect(() => {
    if (activeSubPage) {
      setActiveSubTab(activeSubPage);
    }
  }, [activeSubPage]);

  // Master Data Lists for all 4 tabs
  const [categoriesList, setCategoriesList] = useState(categories);
  const [classifications, setClassifications] = useState([]);
  const [urgencyLevels, setUrgencyLevels] = useState([]);
  const [rejectionReasons, setRejectionReasons] = useState([]);

  // Filters - Tab 1: Kategori Pengaduan
  const [search, setSearch] = useState('');
  const [classificationFilter, setClassificationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Filters - Tab 2: Klasifikasi Laporan
  const [clsSearch, setClsSearch] = useState('');
  const [clsTypeFilter, setClsTypeFilter] = useState('all'); // 'all' | 'emergency' | 'regular'

  // Filters - Tab 3: Tingkat Prioritas & SLA
  const [urgencySearch, setUrgencySearch] = useState('');
  const [urgencyColorFilter, setUrgencyColorFilter] = useState('all');

  // Filters - Tab 4: Alasan Penolakan
  const [reasonSearch, setReasonSearch] = useState('');

  // Modal States
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [isClsModalOpen, setIsClsModalOpen] = useState(false);
  const [clsForm, setClsForm] = useState({ id: null, name: '', is_emergency: false });
  const [isSavingCls, setIsSavingCls] = useState(false);

  const [isUrgencyModalOpen, setIsUrgencyModalOpen] = useState(false);
  const [urgencyForm, setUrgencyForm] = useState({ id: null, name: '', sla_hours: 24, badge_color: 'blue' });
  const [isSavingUrgency, setIsSavingUrgency] = useState(false);

  const [isReasonModalOpen, setIsReasonModalOpen] = useState(false);
  const [reasonForm, setReasonForm] = useState({ id: null, title: '' });
  const [isSavingReason, setIsSavingReason] = useState(false);

  // Confirmation States
  const [deleteTarget, setDeleteTarget] = useState(null); // { tab, item }
  const [toggleTarget, setToggleTarget] = useState(null);
  const [pendingSubmit, setPendingSubmit] = useState(null);

  // Toast Alert
  const [alertMessage, setAlertMessage] = useState(null);

  const showAlert = (text, type = 'success') => {
    setAlertMessage({ text, type });
    setTimeout(() => setAlertMessage(null), 4500);
  };

  // Load all 4 tabs data
  const loadReferenceData = useCallback(async () => {
    try {
      const [catsData, clsData, urgData, reasonData] = await Promise.all([
        api.getAdminCategories(),
        api.getAdminClassifications(),
        api.getAdminUrgencyLevels(),
        api.getAdminRejectionReasons()
      ]);
      if (Array.isArray(catsData)) {
        setCategoriesList(catsData);
        if (parentSetCategories) parentSetCategories(catsData);
      }
      if (Array.isArray(clsData)) setClassifications(clsData);
      if (Array.isArray(urgData)) setUrgencyLevels(urgData);
      if (Array.isArray(reasonData)) setRejectionReasons(reasonData);
    } catch (err) {
      console.warn('Master reference fetch error:', err);
    }
  }, [parentSetCategories]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    if (categories && categories.length > 0 && categoriesList.length === 0) {
      setCategoriesList(categories);
    }
  }, [categories, categoriesList.length]);

  const syncCategories = (newList) => {
    setCategoriesList(newList);
    if (parentSetCategories) parentSetCategories(newList);
  };

  // =========================================================================
  // TAB 1: KATEGORI PENGADUAN
  // =========================================================================
  const initialCategoryForm = {
    name: '',
    slug: '',
    default_department: departments[0]?.code || 'BPBD',
    classification_id: '',
    default_urgency_id: '',
    description: '',
    status: 'active'
  };
  const [formData, setFormData] = useState(initialCategoryForm);
  const [formErrors, setFormErrors] = useState({});

  const handleNameChange = (val) => {
    const slug = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-');

    setFormData((prev) => ({
      ...prev,
      name: val,
      slug: modalMode === 'create' ? slug : prev.slug
    }));
  };

  const handleOpenCreateCategory = () => {
    setModalMode('create');
    setSelectedCategory(null);
    const defaultCls = classifications.find((c) => !c.is_emergency) || classifications[0];
    const defaultUrg = urgencyLevels.find((u) => u.code === 'medium') || urgencyLevels[0];
    setFormData({
      ...initialCategoryForm,
      default_department: departments[0]?.code || 'BPBD',
      classification_id: defaultCls ? String(defaultCls.id) : '',
      default_urgency_id: defaultUrg ? String(defaultUrg.id) : ''
    });
    setFormErrors({});
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat) => {
    setModalMode('edit');
    setSelectedCategory(cat);
    const matchedCls =
      classifications.find((c) => c.id === cat.classification_id) ||
      classifications.find((c) => Boolean(c.is_emergency) === Boolean(cat.is_disaster)) ||
      classifications[0];
    const matchedUrg =
      urgencyLevels.find((u) => u.id === cat.default_urgency_id) ||
      urgencyLevels.find((u) => (u.sla_hours || u.max_response_hours) === cat.sla_hours) ||
      urgencyLevels[0];

    setFormData({
      name: cat.name || '',
      slug: cat.slug || '',
      default_department: cat.default_department || departments[0]?.code || 'BPBD',
      classification_id: matchedCls ? String(matchedCls.id) : '',
      default_urgency_id: matchedUrg ? String(matchedUrg.id) : '',
      description: cat.description || '',
      status: cat.is_active !== false ? 'active' : 'inactive'
    });
    setFormErrors({});
    setIsCategoryModalOpen(true);
  };

  const validateCategoryForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Nama kategori wajib diisi.';
    if (!formData.slug.trim()) {
      errors.slug = 'Slug identifier wajib diisi.';
    } else if (!/^[a-z0-9-]+$/.test(formData.slug.trim())) {
      errors.slug = 'Slug hanya boleh huruf kecil, angka, dan tanda hubung (-).';
    }
    if (!formData.classification_id) errors.classification_id = 'Klasifikasi laporan wajib dipilih.';
    if (!formData.default_urgency_id) errors.default_urgency_id = 'Tingkat prioritas & SLA wajib dipilih.';
    return errors;
  };

  const handleCategorySubmit = (e) => {
    e.preventDefault();
    const errors = validateCategoryForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const chosenCls = classifications.find((c) => String(c.id) === String(formData.classification_id));
    const chosenUrg = urgencyLevels.find((u) => String(u.id) === String(formData.default_urgency_id));
    const isEmergency = Boolean(chosenCls?.is_emergency);
    const slaHours = Number(chosenUrg?.sla_hours || chosenUrg?.max_response_hours || 24);

    setPendingSubmit({
      mode: modalMode,
      payload: {
        name: formData.name.trim(),
        slug: formData.slug.trim().toLowerCase(),
        default_department: formData.default_department,
        classification_id: Number(formData.classification_id),
        default_urgency_id: Number(formData.default_urgency_id),
        is_disaster: isEmergency,
        sla_hours: slaHours,
        is_active: formData.status === 'active',
        description: formData.description.trim()
      }
    });
  };

  const handleConfirmCategorySubmit = async () => {
    if (!pendingSubmit) return;
    const { mode, payload } = pendingSubmit;

    try {
      if (mode === 'create') {
        const saved = await api.createAdminCategory(payload);
        syncCategories([saved, ...categoriesList]);
        showAlert(`Kategori "${saved.name}" berhasil ditambahkan!`);
      } else {
        const saved = await api.updateAdminCategory(selectedCategory.id, payload);
        syncCategories(categoriesList.map((c) => (c.id === selectedCategory.id ? saved : c)));
        showAlert(`Kategori "${saved.name}" berhasil diperbarui!`);
      }
      loadReferenceData();
    } catch (err) {
      showAlert(err?.message || 'Gagal menyimpan kategori pengaduan.', 'error');
    } finally {
      setPendingSubmit(null);
      setIsCategoryModalOpen(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!toggleTarget) return;
    const { tab = 'categories', item } = toggleTarget.tab ? toggleTarget : { tab: 'categories', item: toggleTarget };
    const nextActive = !(item.is_active !== false);

    try {
      if (tab === 'categories') {
        const saved = await api.updateAdminCategory(item.id, { is_active: nextActive });
        syncCategories(categoriesList.map((c) => (c.id === item.id ? saved : c)));
        showAlert(`Status "${item.name}" diubah menjadi ${nextActive ? 'Aktif' : 'Non-aktif'}.`);
      } else if (tab === 'classifications') {
        await api.updateAdminClassification(item.id, { is_active: nextActive });
        showAlert(`Status "${item.name}" diubah menjadi ${nextActive ? 'Aktif' : 'Non-aktif'}.`);
      } else if (tab === 'urgency_levels') {
        await api.updateAdminUrgencyLevel(item.id, { is_active: nextActive });
        showAlert(`Status "${item.name}" diubah menjadi ${nextActive ? 'Aktif' : 'Non-aktif'}.`);
      } else if (tab === 'rejection_reasons') {
        await api.updateAdminRejectionReason(item.id, { is_active: nextActive });
        showAlert(`Status "${item.title}" diubah menjadi ${nextActive ? 'Aktif' : 'Non-aktif'}.`);
      }
      await loadReferenceData();
    } catch (err) {
      showAlert(err?.message || 'Gagal mengubah status.', 'error');
    } finally {
      setToggleTarget(null);
    }
  };

  // =========================================================================
  // TAB 2: KLASIFIKASI LAPORAN HANDLERS (MODAL)
  // =========================================================================
  const handleOpenCreateCls = () => {
    setClsForm({ id: null, name: '', is_emergency: false });
    setIsClsModalOpen(true);
  };

  const handleOpenEditCls = (cls) => {
    setClsForm({ id: cls.id, name: cls.name, is_emergency: Boolean(cls.is_emergency) });
    setIsClsModalOpen(true);
  };

  const handleSaveClassification = async (e) => {
    e.preventDefault();
    if (!clsForm.name.trim()) {
      showAlert('Nama klasifikasi wajib diisi.', 'error');
      return;
    }
    setIsSavingCls(true);
    try {
      if (clsForm.id) {
        await api.updateAdminClassification(clsForm.id, {
          name: clsForm.name.trim(),
          is_emergency: Boolean(clsForm.is_emergency)
        });
        showAlert('Klasifikasi laporan berhasil diperbarui.');
      } else {
        await api.createAdminClassification({
          name: clsForm.name.trim(),
          is_emergency: Boolean(clsForm.is_emergency)
        });
        showAlert('Klasifikasi laporan baru berhasil ditambahkan.');
      }
      setIsClsModalOpen(false);
      setClsForm({ id: null, name: '', is_emergency: false });
      await loadReferenceData();
    } catch (err) {
      showAlert(err?.message || 'Gagal menyimpan klasifikasi laporan.', 'error');
    } finally {
      setIsSavingCls(false);
    }
  };

  // =========================================================================
  // TAB 3: TINGKAT PRIORITAS & SLA HANDLERS (MODAL)
  // =========================================================================
  const handleOpenCreateUrgency = () => {
    setUrgencyForm({ id: null, name: '', sla_hours: 24, badge_color: 'blue' });
    setIsUrgencyModalOpen(true);
  };

  const handleOpenEditUrgency = (lvl) => {
    setUrgencyForm({
      id: lvl.id,
      name: lvl.name,
      sla_hours: lvl.sla_hours || lvl.max_response_hours || 24,
      badge_color: lvl.badge_color || 'blue'
    });
    setIsUrgencyModalOpen(true);
  };

  const handleSaveUrgency = async (e) => {
    e.preventDefault();
    if (!urgencyForm.name.trim()) {
      showAlert('Nama tingkat prioritas wajib diisi.', 'error');
      return;
    }
    if (Number(urgencyForm.sla_hours) < 1) {
      showAlert('Target SLA minimal 1 jam.', 'error');
      return;
    }
    setIsSavingUrgency(true);
    try {
      const payload = {
        name: urgencyForm.name.trim(),
        sla_hours: Number(urgencyForm.sla_hours),
        badge_color: urgencyForm.badge_color
      };
      if (urgencyForm.id) {
        await api.updateAdminUrgencyLevel(urgencyForm.id, payload);
        showAlert('Tingkat prioritas & SLA berhasil diperbarui.');
      } else {
        await api.createAdminUrgencyLevel(payload);
        showAlert('Tingkat prioritas & SLA baru berhasil ditambahkan.');
      }
      setIsUrgencyModalOpen(false);
      setUrgencyForm({ id: null, name: '', sla_hours: 24, badge_color: 'blue' });
      await loadReferenceData();
    } catch (err) {
      showAlert(err?.message || 'Gagal menyimpan tingkat prioritas & SLA.', 'error');
    } finally {
      setIsSavingUrgency(false);
    }
  };

  // =========================================================================
  // TAB 4: ALASAN PENOLAKAN HANDLERS (MODAL)
  // =========================================================================
  const handleOpenCreateReason = () => {
    setReasonForm({ id: null, title: '' });
    setIsReasonModalOpen(true);
  };

  const handleOpenEditReason = (reason) => {
    setReasonForm({ id: reason.id, title: reason.title });
    setIsReasonModalOpen(true);
  };

  const handleSaveRejectionReason = async (e) => {
    e.preventDefault();
    if (!reasonForm.title.trim()) {
      showAlert('Teks alasan penolakan wajib diisi.', 'error');
      return;
    }
    setIsSavingReason(true);
    try {
      if (reasonForm.id) {
        await api.updateAdminRejectionReason(reasonForm.id, { title: reasonForm.title.trim() });
        showAlert('Alasan penolakan berhasil diperbarui.');
      } else {
        await api.createAdminRejectionReason({ title: reasonForm.title.trim() });
        showAlert('Alasan penolakan baru berhasil ditambahkan.');
      }
      setIsReasonModalOpen(false);
      setReasonForm({ id: null, title: '' });
      await loadReferenceData();
    } catch (err) {
      showAlert(err?.message || 'Gagal menyimpan alasan penolakan.', 'error');
    } finally {
      setIsSavingReason(false);
    }
  };

  // =========================================================================
  // UNIFIED DELETE CONFIRMATION (WITH BACKEND RESTRICT PROTECTION)
  // =========================================================================
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const { tab, item } = deleteTarget;

    try {
      if (tab === 'categories') {
        await api.deleteAdminCategory(item.id);
        syncCategories(categoriesList.filter((c) => c.id !== item.id));
        if (onDeleteCategory) onDeleteCategory(item.id);
        showAlert(`Kategori "${item.name}" berhasil dihapus.`);
      } else if (tab === 'classifications') {
        await api.deleteAdminClassification(item.id);
        showAlert(`Klasifikasi "${item.name}" berhasil dihapus.`);
      } else if (tab === 'urgency_levels') {
        await api.deleteAdminUrgencyLevel(item.id);
        showAlert(`Prioritas "${item.name}" berhasil dihapus.`);
      } else if (tab === 'rejection_reasons') {
        await api.deleteAdminRejectionReason(item.id);
        showAlert(`Alasan penolakan "${item.title}" berhasil dihapus.`);
      }
      await loadReferenceData();
    } catch (err) {
      showAlert(err?.message || 'Data tidak dapat dihapus karena sedang digunakan.', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  // Top-right Add button handler & label matching RegionsManager
  const handleOpenAddForCurrentTab = () => {
    if (activeSubTab === 'categories') handleOpenCreateCategory();
    else if (activeSubTab === 'classifications') handleOpenCreateCls();
    else if (activeSubTab === 'urgency_levels') handleOpenCreateUrgency();
    else handleOpenCreateReason();
  };

  const addButtonLabel =
    activeSubTab === 'categories'
      ? 'Tambah Kategori'
      : activeSubTab === 'classifications'
      ? 'Tambah Klasifikasi'
      : activeSubTab === 'urgency_levels'
      ? 'Tambah Prioritas & SLA'
      : 'Tambah Alasan Penolakan';

  // Filtered Lists for All 4 Tabs
  const filteredCategories = categoriesList.filter((cat) => {
    const q = search.toLowerCase();
    const matchSearch =
      (cat.name || '').toLowerCase().includes(q) ||
      (cat.slug || '').toLowerCase().includes(q) ||
      (cat.default_department || '').toLowerCase().includes(q) ||
      (cat.classification_name || '').toLowerCase().includes(q);

    const matchClass =
      classificationFilter === 'all' || String(cat.classification_id) === String(classificationFilter);

    const isActive = cat.is_active !== false;
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && isActive) ||
      (statusFilter === 'inactive' && !isActive);

    return matchSearch && matchClass && matchStatus;
  });

  const filteredClassifications = classifications.filter((cls) => {
    const q = clsSearch.toLowerCase();
    const matchSearch = !q || (cls.name || '').toLowerCase().includes(q) || (cls.slug || '').toLowerCase().includes(q);
    const matchType =
      clsTypeFilter === 'all' ||
      (clsTypeFilter === 'emergency' ? Boolean(cls.is_emergency) : !cls.is_emergency);
    return matchSearch && matchType;
  });

  const filteredUrgencyLevels = urgencyLevels.filter((lvl) => {
    const q = urgencySearch.toLowerCase();
    const matchSearch = !q || (lvl.name || '').toLowerCase().includes(q) || String(lvl.sla_hours || '').includes(q);
    const matchColor = urgencyColorFilter === 'all' || lvl.badge_color === urgencyColorFilter;
    return matchSearch && matchColor;
  });

  const filteredRejectionReasons = rejectionReasons.filter((reason) => {
    const q = reasonSearch.toLowerCase();
    return !q || (reason.title || '').toLowerCase().includes(q);
  });

  const activeCategoriesCount = categoriesList.filter((c) => c.is_active !== false).length;
  const emergencyClassCount = classifications.filter((c) => c.is_emergency).length;

  return (
    <div className="space-y-6">
      {/* Toast Notification Alert */}
      {alertMessage && (
        <div
          className={`fixed top-6 right-6 z-[120] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border animate-in slide-in-from-top-4 duration-300 ${
            alertMessage.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/90 dark:text-rose-200 dark:border-rose-800'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/90 dark:text-emerald-200 dark:border-emerald-800'
          }`}
        >
          {alertMessage.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          )}
          <span className="text-xs font-bold">{alertMessage.text}</span>
          <button
            onClick={() => setAlertMessage(null)}
            className="text-slate-400 hover:text-slate-700 ml-2 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Bar (Dinamis Sesuai Pilihan Dropdown Sidebar Pengaduan) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {activeSubTab === 'classifications'
              ? 'Master Data Klasifikasi Laporan'
              : activeSubTab === 'urgency_levels'
              ? 'Master Data Tingkat Prioritas & SLA'
              : activeSubTab === 'rejection_reasons'
              ? 'Master Data Alasan Penolakan Baku'
              : 'Master Data Kategori Pengaduan'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-gray-400 mt-0.5">
            {activeSubTab === 'classifications'
              ? 'Kelola kelompok induk kategori pengaduan & pemicu modul Pusat Komando Bencana'
              : activeSubTab === 'urgency_levels'
              ? 'Kelola standar tingkat prioritas dan batas waktu tanggap (SLA) penanganan aduan'
              : activeSubTab === 'rejection_reasons'
              ? 'Kelola daftar alasan baku penolakan laporan warga pada tahap verifikasi admin'
              : 'Kelola kategori masalah warga yang terhubung dengan OPD Default, Klasifikasi, dan Prioritas SLA'}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onSwitchTab && (
            <button
              type="button"
              onClick={() => onSwitchTab('analytics_csat')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-gray-200 bg-white dark:bg-gray-900 hover:bg-slate-50 dark:hover:bg-gray-800 border border-slate-200 dark:border-gray-700 shadow-2xs transition-colors cursor-pointer"
            >
              <Star className="w-4 h-4 text-amber-500" />
              <span>Analitik Kategori & CSAT</span>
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

      {/* =====================================================================
          TAB 1: KATEGORI PENGADUAN
      ===================================================================== */}
      {activeSubTab === 'categories' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/80 dark:border-gray-800 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto flex-1">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama kategori, slug, atau OPD..."
                  className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <select
                value={classificationFilter}
                onChange={(e) => setClassificationFilter(e.target.value)}
                className="w-full sm:w-auto px-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-gray-300 cursor-pointer"
              >
                <option value="all">Semua Klasifikasi Laporan</option>
                {classifications.map((cls) => (
                  <option key={cls.id} value={String(cls.id)}>
                    {cls.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full sm:w-auto px-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-gray-300 cursor-pointer"
              >
                <option value="all">Semua Status</option>
                <option value="active">Status: Aktif</option>
                <option value="inactive">Status: Non-aktif</option>
              </select>
            </div>

            <div className="text-xs font-medium text-slate-500 dark:text-gray-400">
              Menampilkan <b className="text-slate-800 dark:text-white">{filteredCategories.length}</b> dari <b>{categoriesList.length}</b> kategori
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 shadow-xs overflow-hidden">
            {isLoading && categoriesList.length === 0 ? (
              <TableSkeleton rows={5} columns={6} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 dark:bg-gray-800/80 border-b border-slate-200/80 dark:border-gray-700 text-[11px] font-extrabold text-slate-500 dark:text-gray-400 uppercase tracking-wider">
                      <th className="py-3.5 px-6">Kategori Pengaduan</th>
                      <th className="py-3.5 px-4">Klasifikasi (Relasi)</th>
                      <th className="py-3.5 px-4">OPD Default</th>
                      <th className="py-3.5 px-4">Prioritas & Target SLA</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Created / Updated</th>
                      <th className="py-3.5 px-6 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                    {filteredCategories.map((cat) => {
                      const isActive = cat.is_active !== false;
                      const isEmergency = Boolean(cat.classification?.is_emergency ?? cat.is_disaster);
                      const urgencyColor = cat.default_urgency?.badge_color || (isEmergency ? 'red' : 'blue');
                      const urgencyStyle = BADGE_COLOR_STYLES[urgencyColor] || BADGE_COLOR_STYLES.blue;
                      const slaHours = cat.default_urgency?.sla_hours || cat.sla_hours || 24;

                      return (
                        <tr key={cat.id} className="hover:bg-slate-50/80 dark:hover:bg-gray-800/50 transition-colors">
                          <td className="py-4 px-6">
                            <div className="font-bold text-slate-900 dark:text-white text-xs">{cat.name}</div>
                            <div className="text-[11px] font-mono text-slate-400 mt-0.5">/{cat.slug}</div>
                            {cat.description && (
                              <div className="text-[11px] text-slate-500 dark:text-gray-400 line-clamp-1 max-w-xs mt-0.5">
                                {cat.description}
                              </div>
                            )}
                          </td>

                          <td className="py-4 px-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                isEmergency
                                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                                  : 'bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-300 border-slate-200 dark:border-gray-700'
                              }`}
                            >
                              {isEmergency ? <Flame className="w-3.5 h-3.5 text-rose-600" /> : <Shield className="w-3.5 h-3.5 text-teal-600" />}
                              <span>{cat.classification?.name || cat.classification_name}</span>
                            </span>
                          </td>

                          <td className="py-4 px-4">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-gray-800 text-slate-800 dark:text-gray-200 font-bold text-xs border border-slate-200/80 dark:border-gray-700">
                              <Building2 className="w-3.5 h-3.5 text-teal-600" />
                              <span>{cat.default_department}</span>
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <div className="flex flex-col items-start gap-1">
                              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold border ${urgencyStyle.cls}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${urgencyStyle.dot}`} />
                                {cat.default_urgency?.name || cat.urgency_name}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-slate-600 dark:text-gray-400">
                                <Timer className="w-3 h-3 text-slate-400" />
                                Target SLA: &lt; {slaHours} Jam
                              </span>
                            </div>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isActive
                                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                                  : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-400'
                              }`}
                            >
                              {isActive ? 'Aktif' : 'Non-aktif'}
                            </span>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <StackedDates createdAt={cat.created_at} updatedAt={cat.updated_at} />
                          </td>

                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1 justify-end">
                              <button
                                type="button"
                                onClick={() => setToggleTarget({ tab: 'categories', item: cat })}
                                title={isActive ? 'Nonaktifkan' : 'Aktifkan'}
                                className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-gray-800 cursor-pointer"
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditCategory(cat)}
                                title="Ubah"
                                className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-gray-800 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget({ tab: 'categories', item: cat })}
                                title="Hapus"
                                className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-gray-800 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: KLASIFIKASI LAPORAN (Full-Width Layout Sama dengan Tab 1)
      ===================================================================== */}
      {activeSubTab === 'classifications' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/80 dark:border-gray-800 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto flex-1">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={clsSearch}
                  onChange={(e) => setClsSearch(e.target.value)}
                  placeholder="Cari nama atau slug klasifikasi laporan..."
                  className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <select
                value={clsTypeFilter}
                onChange={(e) => setClsTypeFilter(e.target.value)}
                className="w-full sm:w-auto px-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-gray-300 cursor-pointer"
              >
                <option value="all">Semua Jenis Klasifikasi</option>
                <option value="emergency">Radar Pusat Bencana</option>
                <option value="regular">Layanan Reguler</option>
              </select>
            </div>

            <div className="text-xs font-medium text-slate-500 dark:text-gray-400">
              Menampilkan <b className="text-slate-800 dark:text-white">{filteredClassifications.length}</b> dari <b>{classifications.length}</b> klasifikasi
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-gray-800/80 border-b border-slate-200/80 dark:border-gray-700 text-[11px] font-extrabold text-slate-500 dark:text-gray-400 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Nama Klasifikasi</th>
                    <th className="py-3.5 px-4">Jenis / Radar Bencana</th>
                    <th className="py-3.5 px-4">Kategori Terhubung</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Created / Updated</th>
                    <th className="py-3.5 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                  {filteredClassifications.map((cls) => {
                    const isActive = cls.is_active !== false;
                    return (
                    <tr key={cls.id} className="hover:bg-slate-50/80 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900 dark:text-white text-xs">{cls.name}</div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">/{cls.slug}</div>
                      </td>
                      <td className="py-4 px-4">
                        {cls.is_emergency ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                            <Flame className="w-3.5 h-3.5" />
                            Radar Pusat Bencana
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-300 border border-slate-200 dark:border-gray-700">
                            <Shield className="w-3.5 h-3.5 text-teal-600" />
                            Layanan Reguler
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-300 border border-slate-200 dark:border-gray-700">
                          {cls.categories_count ?? 0} Kategori
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive
                              ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                              : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-400'
                          }`}
                        >
                          {isActive ? 'Aktif' : 'Non-aktif'}
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <StackedDates createdAt={cls.created_at} updatedAt={cls.updated_at} />
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => setToggleTarget({ tab: 'classifications', item: cls })}
                            title={isActive ? 'Nonaktifkan' : 'Aktifkan'}
                            className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-gray-800 cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditCls(cls)}
                            title="Ubah"
                            className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-gray-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ tab: 'classifications', item: cls })}
                            title="Hapus"
                            className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-gray-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: TINGKAT PRIORITAS & SLA (Full-Width Layout Sama dengan Tab 1)
      ===================================================================== */}
      {activeSubTab === 'urgency_levels' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/80 dark:border-gray-800 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto flex-1">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={urgencySearch}
                  onChange={(e) => setUrgencySearch(e.target.value)}
                  placeholder="Cari nama tingkat prioritas atau jam SLA..."
                  className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <select
                value={urgencyColorFilter}
                onChange={(e) => setUrgencyColorFilter(e.target.value)}
                className="w-full sm:w-auto px-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-gray-300 cursor-pointer"
              >
                <option value="all">Semua Warna Badge</option>
                <option value="red">Merah (Kritis / Siaga 1)</option>
                <option value="amber">Amber (Prioritas Tinggi)</option>
                <option value="blue">Biru (Prioritas Sedang)</option>
                <option value="slate">Abu-abu (Prioritas Ringan)</option>
              </select>
            </div>

            <div className="text-xs font-medium text-slate-500 dark:text-gray-400">
              Menampilkan <b className="text-slate-800 dark:text-white">{filteredUrgencyLevels.length}</b> dari <b>{urgencyLevels.length}</b> prioritas
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-gray-800/80 border-b border-slate-200/80 dark:border-gray-700 text-[11px] font-extrabold text-slate-500 dark:text-gray-400 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Tingkat Prioritas</th>
                    <th className="py-3.5 px-4">Target SLA Respon</th>
                    <th className="py-3.5 px-4">Pemakaian Relasi</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Created / Updated</th>
                    <th className="py-3.5 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                  {filteredUrgencyLevels.map((lvl) => {
                    const style = BADGE_COLOR_STYLES[lvl.badge_color] || BADGE_COLOR_STYLES.blue;
                    const hours = lvl.sla_hours || lvl.max_response_hours || 24;
                    const isActive = lvl.is_active !== false;
                    return (
                      <tr key={lvl.id} className="hover:bg-slate-50/80 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${style.cls}`}>
                            <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                            {lvl.name}
                          </span>
                          <div className="text-[11px] font-mono text-slate-400 mt-1">Kode: {lvl.code}</div>
                        </td>
                        <td className="py-4 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-gray-800 text-slate-800 dark:text-gray-200 font-mono font-bold text-xs border border-slate-200 dark:border-gray-700">
                            <Timer className="w-3.5 h-3.5 text-teal-600" />
                            &lt; {hours} Jam
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="text-xs font-semibold text-slate-700 dark:text-gray-300">
                            <b>{lvl.categories_count ?? 0}</b> Kategori • <b>{lvl.complaints_count ?? 0}</b> Tiket
                          </div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isActive
                                ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-400'
                            }`}
                          >
                            {isActive ? 'Aktif' : 'Non-aktif'}
                          </span>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <StackedDates createdAt={lvl.created_at} updatedAt={lvl.updated_at} />
                        </td>
                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 justify-end">
                            <button
                              type="button"
                              onClick={() => setToggleTarget({ tab: 'urgency_levels', item: lvl })}
                              title={isActive ? 'Nonaktifkan' : 'Aktifkan'}
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditUrgency(lvl)}
                              title="Ubah"
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget({ tab: 'urgency_levels', item: lvl })}
                              title="Hapus"
                              className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-gray-800 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: ALASAN PENOLAKAN (Full-Width Layout Sama dengan Tab 1)
      ===================================================================== */}
      {activeSubTab === 'rejection_reasons' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/80 dark:border-gray-800 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={reasonSearch}
                onChange={(e) => setReasonSearch(e.target.value)}
                placeholder="Cari teks alasan penolakan..."
                className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div className="text-xs font-medium text-slate-500 dark:text-gray-400">
              Menampilkan <b className="text-slate-800 dark:text-white">{filteredRejectionReasons.length}</b> dari <b>{rejectionReasons.length}</b> alasan penolakan
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-gray-800/80 border-b border-slate-200/80 dark:border-gray-700 text-[11px] font-extrabold text-slate-500 dark:text-gray-400 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Alasan Penolakan Baku</th>
                    <th className="py-3.5 px-4">Total Dipakai</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Created / Updated</th>
                    <th className="py-3.5 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                  {filteredRejectionReasons.map((reason) => {
                    const isActive = reason.is_active !== false;
                    return (
                    <tr key={reason.id} className="hover:bg-slate-50/80 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="py-4 px-6 font-bold text-slate-900 dark:text-white text-xs">
                        {reason.title}
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-300 border border-slate-200 dark:border-gray-700">
                          {reason.usage_count ?? 0} Tiket
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive
                              ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                              : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-400'
                          }`}
                        >
                          {isActive ? 'Aktif' : 'Non-aktif'}
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <StackedDates createdAt={reason.created_at} updatedAt={reason.updated_at} />
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => setToggleTarget({ tab: 'rejection_reasons', item: reason })}
                            title={isActive ? 'Nonaktifkan' : 'Aktifkan'}
                            className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-gray-800 cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditReason(reason)}
                            title="Ubah"
                            className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-gray-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ tab: 'rejection_reasons', item: reason })}
                            title="Hapus"
                            className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-gray-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL TAB 1: TAMBAH / EDIT KATEGORI
      ===================================================================== */}
      {isCategoryModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white dark:bg-gray-900 w-full max-w-lg rounded-3xl border border-slate-200 dark:border-gray-800 shadow-2xl overflow-hidden">
              <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
                    <Tags className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black">
                      {modalMode === 'create' ? 'Tambah Kategori Pengaduan' : 'Perbarui Kategori Pengaduan'}
                    </h3>
                    <p className="text-[11px] text-slate-300">
                      Relasikan kategori ke OPD Default, Klasifikasi, dan Tingkat Prioritas & SLA
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCategorySubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Nama Kategori Pengaduan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="Contoh: Jalan, Jembatan & Drainase"
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-teal-600"
                  />
                  {formErrors.name && <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.name}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                      Slug URL <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-teal-600"
                    />
                    {formErrors.slug && <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.slug}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                      OPD Default (Relasi)
                    </label>
                    <select
                      value={formData.default_department}
                      onChange={(e) => setFormData({ ...formData, default_department: e.target.value })}
                      className="w-full h-11 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 cursor-pointer"
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.code}>
                          {d.code} - {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                      Klasifikasi Laporan (Tab 2) <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.classification_id}
                      onChange={(e) => setFormData({ ...formData, classification_id: e.target.value })}
                      className="w-full h-11 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 cursor-pointer"
                    >
                      <option value="">-- Pilih Klasifikasi --</option>
                      {classifications.map((cls) => (
                        <option key={cls.id} value={String(cls.id)}>
                          {cls.name} {cls.is_emergency ? '(Darurat)' : ''}
                        </option>
                      ))}
                    </select>
                    {formErrors.classification_id && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.classification_id}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                      Prioritas & Target SLA (Tab 3) <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.default_urgency_id}
                      onChange={(e) => setFormData({ ...formData, default_urgency_id: e.target.value })}
                      className="w-full h-11 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 cursor-pointer"
                    >
                      <option value="">-- Pilih Prioritas & SLA --</option>
                      {urgencyLevels.map((u) => (
                        <option key={u.id} value={String(u.id)}>
                          {u.name} (SLA &lt; {u.sla_hours || u.max_response_hours} Jam)
                        </option>
                      ))}
                    </select>
                    {formErrors.default_urgency_id && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.default_urgency_id}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Status Operasional
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full h-11 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 cursor-pointer"
                  >
                    <option value="active">Aktif (Tampil di Form Pengaduan Warga)</option>
                    <option value="inactive">Non-aktif (Disembunyikan)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Deskripsi Cakupan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Penjelasan singkat contoh aduan dalam kategori ini..."
                    className="w-full p-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setIsCategoryModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-gray-300 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 cursor-pointer"
                  >
                    {modalMode === 'create' ? 'Simpan Kategori' : 'Simpan Perubahan'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* =====================================================================
          MODAL TAB 2: TAMBAH / EDIT KLASIFIKASI LAPORAN
      ===================================================================== */}
      {isClsModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-3xl border border-slate-200 dark:border-gray-800 shadow-2xl overflow-hidden">
              <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
                    <Flame className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black">
                      {clsForm.id ? 'Edit Klasifikasi Laporan' : 'Tambah Klasifikasi Laporan'}
                    </h3>
                    <p className="text-[11px] text-slate-300">
                      Kelompok induk kategori pengaduan & pemicu modul Pusat Bencana
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsClsModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveClassification} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Nama Klasifikasi <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={clsForm.name}
                    onChange={(e) => setClsForm({ ...clsForm, name: e.target.value })}
                    placeholder="Contoh: Aspirasi & Fasilitas Publik"
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="cls_modal_emergency_toggle"
                    checked={clsForm.is_emergency}
                    onChange={(e) => setClsForm({ ...clsForm, is_emergency: e.target.checked })}
                    className="w-4 h-4 text-rose-600 rounded border-rose-300 mt-0.5 cursor-pointer"
                  />
                  <label htmlFor="cls_modal_emergency_toggle" className="cursor-pointer">
                    <span className="text-xs font-extrabold text-rose-900 dark:text-rose-200 block">
                      Masuk Radar Pusat Bencana
                    </span>
                    <span className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5 block leading-relaxed">
                      Aktifkan jika seluruh kategori di bawah klasifikasi ini bersifat darurat bencana.
                    </span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setIsClsModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-gray-300 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingCls}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 cursor-pointer disabled:opacity-60"
                  >
                    {isSavingCls ? 'Menyimpan...' : clsForm.id ? 'Simpan Perubahan' : 'Simpan Klasifikasi'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* =====================================================================
          MODAL TAB 3: TAMBAH / EDIT TINGKAT PRIORITAS & SLA
      ===================================================================== */}
      {isUrgencyModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-3xl border border-slate-200 dark:border-gray-800 shadow-2xl overflow-hidden">
              <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
                    <Timer className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black">
                      {urgencyForm.id ? 'Edit Tingkat Prioritas & SLA' : 'Tambah Tingkat Prioritas & SLA'}
                    </h3>
                    <p className="text-[11px] text-slate-300">
                      Standar target waktu tanggap yang terhubung ke halaman Pipeline & SLA
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsUrgencyModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveUrgency} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Nama Prioritas <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={urgencyForm.name}
                    onChange={(e) => setUrgencyForm({ ...urgencyForm, name: e.target.value })}
                    placeholder="Contoh: Prioritas Tinggi"
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Target SLA (Jam) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={urgencyForm.sla_hours}
                    onChange={(e) => setUrgencyForm({ ...urgencyForm, sla_hours: e.target.value })}
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Warna Badge
                  </label>
                  <select
                    value={urgencyForm.badge_color}
                    onChange={(e) => setUrgencyForm({ ...urgencyForm, badge_color: e.target.value })}
                    className="w-full h-11 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 cursor-pointer"
                  >
                    <option value="red">Merah (red — Kritis / Siaga 1)</option>
                    <option value="amber">Kuning Amber (amber — Prioritas Tinggi)</option>
                    <option value="blue">Biru (blue — Prioritas Sedang)</option>
                    <option value="slate">Abu-abu (slate — Prioritas Ringan)</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setIsUrgencyModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-gray-300 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingUrgency}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 cursor-pointer disabled:opacity-60"
                  >
                    {isSavingUrgency ? 'Menyimpan...' : urgencyForm.id ? 'Simpan Perubahan' : 'Simpan Prioritas'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* =====================================================================
          MODAL TAB 4: TAMBAH / EDIT ALASAN PENOLAKAN
      ===================================================================== */}
      {isReasonModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white dark:bg-gray-900 w-full max-w-md rounded-3xl border border-slate-200 dark:border-gray-800 shadow-2xl overflow-hidden">
              <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
                    <Ban className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black">
                      {reasonForm.id ? 'Edit Alasan Penolakan' : 'Tambah Alasan Penolakan'}
                    </h3>
                    <p className="text-[11px] text-slate-300">
                      Pilihan alasan baku saat admin menolak laporan pada antrean verifikasi
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsReasonModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveRejectionReason} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Teks Alasan Penolakan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={reasonForm.title}
                    onChange={(e) => setReasonForm({ ...reasonForm, title: e.target.value })}
                    placeholder="Contoh: Data & Bukti Foto Tidak Lengkap"
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setIsReasonModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-gray-300 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingReason}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 cursor-pointer disabled:opacity-60"
                  >
                    {isSavingReason ? 'Menyimpan...' : reasonForm.id ? 'Simpan Perubahan' : 'Simpan Alasan'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Confirmation Modals */}
      <ConfirmActionModal
        isOpen={Boolean(pendingSubmit)}
        onClose={() => setPendingSubmit(null)}
        onConfirm={handleConfirmCategorySubmit}
        variant="info"
        icon={Tags}
        badgeLabel="Konfirmasi Kategori"
        title={pendingSubmit?.mode === 'create' ? 'Simpan Kategori Baru?' : 'Perbarui Data Kategori?'}
        description="Pastikan relasi OPD Default, Klasifikasi Laporan, dan Tingkat Prioritas & SLA sudah sesuai."
        confirmLabel="Ya, Simpan"
      />

      <ConfirmActionModal
        isOpen={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleConfirmToggleStatus}
        variant="warning"
        icon={Power}
        badgeLabel="Status Master Data"
        title={`Ubah Status "${toggleTarget?.item?.name || toggleTarget?.item?.title || toggleTarget?.name}"?`}
        description="Perubahan status menentukan apakah data master ini aktif digunakan dalam sistem pengaduan."
        confirmLabel="Ya, Ubah Status"
      />

      <ConfirmActionModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        variant="danger"
        icon={Trash2}
        badgeLabel="Hapus Master Data"
        title={`Hapus "${deleteTarget?.item?.name || deleteTarget?.item?.title}"?`}
        description="Sistem akan menolak penghapusan secara otomatis apabila data referensi ini masih digunakan oleh kategori atau pengaduan aktif."
        confirmLabel="Ya, Hapus Data"
      />
    </div>
  );
}
