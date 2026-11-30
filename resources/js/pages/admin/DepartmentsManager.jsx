import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  Plus,
  Trash2,
  Pencil,
  Search,
  X,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Power,
  ShieldCheck,
  Timer,
  Users,
  ArrowUpRight,
  MapPin
} from 'lucide-react';
import ConfirmActionModal from '../../components/ui/ConfirmActionModal';
import TableSkeleton from '../../components/ui/TableSkeleton';
import { formatDateDMY, formatDateTime } from '../../utils/timeline';

export default function AdminDepartmentsManager({
  departments = [],
  isLoading = false,
  initialPage = 'dinas',
  onAddDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
  onSwitchTab
}) {
  const [activePage, setActivePage] = useState(initialPage === 'satuan_opd' ? 'satuan_opd' : 'dinas');
  const [deptList, setDeptList] = useState(departments);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'

  const resolveUnitType = (dept) => {
    if (dept?.unit_type === 'dinas' || dept?.unit_type === 'satuan_opd') {
      return dept.unit_type;
    }
    const code = String(dept?.code || '').toUpperCase();
    const name = String(dept?.name || '');
    if (['BPBD', 'SATPOL-PP', 'SATPOLPP'].includes(code) || /^(badan|satuan)/i.test(name.trim())) {
      return 'satuan_opd';
    }
    return 'dinas';
  };

  const handleSwitchPage = (nextPage) => {
    setActivePage(nextPage);
    setSearch('');
    setStatusFilter('all');
    if (typeof window !== 'undefined') {
      const nextUrl = nextPage === 'satuan_opd' ? '/admin/departments/satuan-opd' : '/admin/departments/dinas';
      if (window.location.pathname !== nextUrl) {
        window.history.pushState({ tab: 'departments', deptPage: nextPage }, '', nextUrl);
      }
    }
  };

  React.useEffect(() => {
    const syncFromPath = () => {
      if (typeof window === 'undefined') return;
      const path = window.location.pathname.replace(/\/+$/, '');
      if (path === '/admin/departments/satuan-opd') {
        setActivePage('satuan_opd');
      } else if (path === '/admin/departments/dinas' || path === '/admin/departments') {
        setActivePage('dinas');
      }
    };
    window.addEventListener('popstate', syncFromPath);
    return () => window.removeEventListener('popstate', syncFromPath);
  }, []);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit'
  const [selectedDept, setSelectedDept] = useState(null);

  // Confirmation States
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [pendingSubmit, setPendingSubmit] = useState(null);

  // Alert Notifications
  const [alertMessage, setAlertMessage] = useState(null);

  // Form State
  const initialForm = {
    name: '',
    code: '',
    unit_type: 'dinas',
    head_officer: '',
    office_address: '',
    service_area: 'Kabupaten Sumedang',
    contact_phone: '',
    contact_email: '',
    description: '',
    sla_target_hours: 24,
    status: 'active'
  };
  const [formData, setFormData] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});

  const showAlert = (text, type = 'success') => {
    setAlertMessage({ text, type });
    setTimeout(() => setAlertMessage(null), 4000);
  };

  // Keep local state in sync when parent departments prop changes
  React.useEffect(() => {
    setDeptList(departments);
  }, [departments]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setModalMode('create');
    setSelectedDept(null);
    setFormData({
      ...initialForm,
      unit_type: activePage
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (dept) => {
    setModalMode('edit');
    setSelectedDept(dept);
    setFormData({
      name: dept.name || '',
      code: dept.code || '',
      unit_type: resolveUnitType(dept),
      head_officer: dept.head_officer === 'Belum Ditentukan' ? '' : (dept.head_officer || ''),
      office_address: dept.office_address === '-' ? '' : (dept.office_address || ''),
      service_area: dept.service_area || 'Kabupaten Sumedang',
      contact_phone: dept.contact_phone === '-' ? '' : (dept.contact_phone || ''),
      contact_email: dept.contact_email === '-' ? '' : (dept.contact_email || ''),
      description: dept.description || '',
      sla_target_hours: dept.sla_target_hours ?? 24,
      status: dept.status || 'active'
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Validation
  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Nama instansi wajib diisi.';

    if (formData.contact_email.trim() && !/\S+@\S+\.\S+/.test(formData.contact_email.trim())) {
      errors.contact_email = 'Format email dinas tidak valid.';
    }

    return errors;
  };

  // Handle Form Submit -> Buka Konfirmasi Sebelum Simpan
  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const autoCode =
      (formData.code || '').trim().toUpperCase() ||
      formData.name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 15) ||
      'OPD';

    setPendingSubmit({
      mode: modalMode,
      payload: {
        name: formData.name.trim(),
        code: autoCode,
        unit_type: formData.unit_type || activePage,
        head_officer: formData.head_officer.trim() || 'Belum Ditentukan',
        office_address: formData.office_address.trim() || '-',
        service_area: formData.service_area.trim() || 'Kabupaten Sumedang',
        contact_phone: formData.contact_phone.trim() || '-',
        contact_email: formData.contact_email.trim() || '-',
        description: formData.description.trim(),
        sla_target_hours: Number(formData.sla_target_hours) || 24,
        status: formData.status
      }
    });
  };

  // Eksekusi Simpan Setelah Konfirmasi
  const handleConfirmSubmit = () => {
    if (!pendingSubmit) return;
    const { mode, payload } = pendingSubmit;
    const nowIso = new Date().toISOString();

    if (mode === 'create') {
      const newDepartment = {
        id: Date.now(),
        ...payload,
        active_cases: 0,
        created_at: nowIso,
        updated_at: nowIso
      };

      const updated = [newDepartment, ...deptList];
      setDeptList(updated);
      if (onAddDepartment) onAddDepartment(newDepartment);
      showAlert(`Instansi ${newDepartment.code} berhasil ditambahkan!`);
    } else {
      const updatedDept = {
        ...selectedDept,
        ...payload,
        updated_at: nowIso
      };

      const updated = deptList.map((d) => (d.id === selectedDept.id ? updatedDept : d));
      setDeptList(updated);
      if (onUpdateDepartment) onUpdateDepartment(updatedDept);
      showAlert(`Data instansi ${updatedDept.code} berhasil diperbarui!`);
    }

    setPendingSubmit(null);
    setIsModalOpen(false);
  };

  // Request Toggle Department Status -> Buka Konfirmasi
  const handleToggleStatus = (dept) => {
    setToggleTarget(dept);
  };

  // Eksekusi Toggle Status Setelah Konfirmasi
  const handleConfirmToggleStatus = () => {
    if (!toggleTarget) return;
    const dept = toggleTarget;
    const nextStatus = dept.status === 'active' ? 'inactive' : 'active';
    const nowIso = new Date().toISOString();
    const updated = deptList.map((d) =>
      d.id === dept.id ? { ...d, status: nextStatus, updated_at: nowIso } : d
    );
    setDeptList(updated);
    const updatedDept = { ...dept, status: nextStatus, updated_at: nowIso };
    if (onUpdateDepartment) onUpdateDepartment(updatedDept);
    showAlert(
      `Status ${dept.code} diubah menjadi ${nextStatus === 'active' ? 'Aktif' : 'Non-aktif'}.`
    );
    setToggleTarget(null);
  };

  // Delete Confirm
  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    const updated = deptList.filter((d) => d.id !== deleteTarget.id);
    setDeptList(updated);
    if (onDeleteDepartment) onDeleteDepartment(deleteTarget.id);
    showAlert(`Instansi ${deleteTarget.code} berhasil dihapus dari sistem.`, 'error');
    setDeleteTarget(null);
  };

  // Split lists by Page (Dinas vs Satuan & Badan OPD)
  const dinasList = deptList.filter((d) => resolveUnitType(d) === 'dinas');
  const satuanList = deptList.filter((d) => resolveUnitType(d) === 'satuan_opd');
  const currentPageList = activePage === 'satuan_opd' ? satuanList : dinasList;
  const isSatuanPage = activePage === 'satuan_opd';

  // Filtered List (berdasarkan halaman aktif)
  const filteredDepartments = currentPageList.filter((dept) => {
    const q = search.toLowerCase();
    const matchSearch =
      (dept.name || '').toLowerCase().includes(q) ||
      (dept.code || '').toLowerCase().includes(q) ||
      (dept.head_officer || '').toLowerCase().includes(q) ||
      (dept.contact_phone || '').toLowerCase().includes(q) ||
      (dept.contact_email || '').toLowerCase().includes(q);

    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && dept.status === 'active') ||
      (statusFilter === 'inactive' && dept.status === 'inactive');

    return matchSearch && matchStatus;
  });

  // Stats calculation (khusus halaman aktif)
  const totalDepts = currentPageList.length;
  const activeDepts = currentPageList.filter((d) => d.status === 'active').length;
  const totalActiveCases = currentPageList.reduce((acc, curr) => acc + (curr.active_cases || 0), 0);

  return (
    <div className="space-y-6">
      
      {/* Toast Notification Alert */}
      {alertMessage && (
        <div
          className={`fixed top-6 right-6 z-[120] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border animate-in slide-in-from-top-4 duration-300 ${
            alertMessage.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          {alertMessage.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          )}
          <span className="text-xs font-bold">{alertMessage.text}</span>
          <button
            onClick={() => setAlertMessage(null)}
            className="text-slate-400 hover:text-slate-700 ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {isSatuanPage ? 'Master Data Satuan & Badan OPD' : 'Master Data Dinas Teknis'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-gray-400 mt-0.5">
            {isSatuanPage
              ? 'Kelola satuan kerja dan badan khusus daerah (BPBD, Satpol PP, dan satuan tanggap darurat)'
              : 'Kelola daftar dinas teknis Kabupaten Sumedang penanggung jawab disposisi pengaduan warga'}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onSwitchTab && (
            <button
              type="button"
              onClick={() => onSwitchTab('analytics_opd')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-gray-200 bg-white dark:bg-gray-900 hover:bg-slate-50 dark:hover:bg-gray-800 border border-slate-200 dark:border-gray-700 shadow-2xs transition-colors cursor-pointer"
            >
              <Building2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>Kinerja OPD</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 transition-all cursor-pointer hover:-translate-y-0.5 active:translate-y-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isSatuanPage ? 'Tambah Satuan OPD Baru' : 'Tambah Dinas Baru'}</span>
          </button>
        </div>
      </div>

      {/* 2-Tab Switcher (Gaya & Posisi Persis Sama dengan Page Wilayah & Desa) */}
      <div className="bg-white dark:bg-gray-900 p-1.5 rounded-2xl border border-slate-200/80 dark:border-gray-800 shadow-2xs flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => handleSwitchPage('dinas')}
          className={`flex-1 min-w-[160px] px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            !isSatuanPage
              ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-gray-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>1. Master Dinas Teknis</span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
              !isSatuanPage
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300'
            }`}
          >
            {dinasList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSwitchPage('satuan_opd')}
          className={`flex-1 min-w-[160px] px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
            isSatuanPage
              ? 'bg-slate-900 dark:bg-teal-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-gray-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>2. Master Satuan & Badan OPD</span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
              isSatuanPage
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300'
            }`}
          >
            {satuanList.length}
          </span>
        </button>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-slate-200/80 dark:border-gray-800 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto flex-1">
          {/* Search Input */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, kode, atau PIC instansi..."
              className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:bg-white dark:focus:bg-gray-800 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-gray-800 p-1 rounded-xl w-full sm:w-auto text-xs font-semibold">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                statusFilter === 'all' ? 'bg-white dark:bg-gray-700 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500 dark:text-gray-400 hover:text-slate-800 dark:hover:text-gray-200'
              }`}
            >
              Semua ({totalDepts})
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                statusFilter === 'active' ? 'bg-white dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 shadow-xs' : 'text-slate-500 dark:text-gray-400 hover:text-slate-800 dark:hover:text-gray-200'
              }`}
            >
              Aktif ({activeDepts})
            </button>
            <button
              onClick={() => setStatusFilter('inactive')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                statusFilter === 'inactive' ? 'bg-white dark:bg-gray-700 text-rose-700 dark:text-rose-400 shadow-xs' : 'text-slate-500 dark:text-gray-400 hover:text-slate-800 dark:hover:text-gray-200'
              }`}
            >
              Non-aktif ({totalDepts - activeDepts})
            </button>
          </div>
        </div>
      </div>

      {/* Loading Skeleton / Empty State / Table */}
      {isLoading && deptList.length === 0 ? (
        <TableSkeleton
          headers={[
            'Instansi OPD',
            'PIC & Kontak',
            'Status',
            'Created / Updated',
            'Aksi'
          ]}
          rows={5}
          label="Memuat data instansi OPD..."
        />
      ) : filteredDepartments.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-3xl border border-dashed border-slate-200 dark:border-gray-800 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-gray-800 text-slate-400 dark:text-gray-500 flex items-center justify-center mx-auto mb-3">
            <Building2 className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-slate-800 dark:text-white">Tidak ada instansi yang cocok</h4>
          <p className="text-xs text-slate-500 dark:text-gray-400 mt-1 max-w-sm mx-auto">
            {search ? `Tidak ada data dengan kata kunci "${search}".` : 'Daftar instansi saat ini kosong.'}
          </p>
          {(search || statusFilter !== 'all') && (
            <button
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
              }}
              className="mt-4 px-4 py-2 rounded-xl text-xs font-bold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/40 border border-teal-200 dark:border-teal-800 transition-colors cursor-pointer"
            >
              Reset Filter
            </button>
          )}
        </div>
      ) : (
        /* ======================== TABLE VIEW ======================== */
        <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-gray-800/80 border-b border-slate-200/70 dark:border-gray-700 text-slate-400 dark:text-gray-400 font-extrabold uppercase text-[10px]">
                <tr>
                  <th className="py-3.5 px-6">Instansi OPD</th>
                  <th className="py-3.5 px-4">PIC & Kontak</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Created / Updated</th>
                  <th className="py-3.5 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
                {filteredDepartments.map((dept) => {
                  const isActive = dept.status === 'active';
                  return (
                    <tr key={dept.id} className="hover:bg-slate-50/60 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white line-clamp-1">{dept.name}</div>
                          <div className="text-[10px] text-slate-400 dark:text-gray-500 flex items-center gap-1 mt-0.5 line-clamp-1">
                            <MapPin className="w-3 h-3 shrink-0 text-teal-600 dark:text-teal-400" />
                            <span>{dept.service_area || 'Kabupaten Sumedang'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800 dark:text-gray-200 whitespace-nowrap">{dept.head_officer}</div>
                        <div className="text-slate-500 dark:text-gray-400 font-mono text-[10px] mt-0.5">{dept.contact_phone}</div>
                        <div className="text-slate-400 dark:text-gray-500 text-[10px]">{dept.contact_email}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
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
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="space-y-0.5 text-[11px]">
                          <div className="text-slate-700 dark:text-gray-300 font-medium" title={formatDateTime(dept.created_at)}>
                            <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Dibuat:</span>
                            <span className="font-mono">{dept.created_at ? formatDateDMY(dept.created_at) : '-'}</span>
                          </div>
                          <div className="text-slate-500 dark:text-gray-400" title={formatDateTime(dept.updated_at)}>
                            <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Diubah:</span>
                            <span className="font-mono">{dept.updated_at ? formatDateDMY(dept.updated_at) : '-'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 justify-end">
                          <button
                            onClick={() => handleToggleStatus(dept)}
                            title={isActive ? 'Nonaktifkan' : 'Aktifkan'}
                            className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-gray-800 cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(dept)}
                            title="Ubah"
                            className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-gray-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(dept)}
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
      )}

      {/* ==============================================================
          MODAL: TAMBAH / UBAH DATA INSTANSI / OPD (PORTAL)
         ============================================================== */}
      {isModalOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 dark:bg-black/80 backdrop-blur-md transition-all duration-200 animate-in fade-in overflow-y-auto">
          <div className="w-full max-w-xl bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-3xl shadow-2xl relative z-10 overflow-hidden ring-1 ring-black/5 animate-in zoom-in-95 duration-200 my-auto">
            
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-200 dark:border-gray-800 flex items-center justify-between bg-slate-50/80 dark:bg-gray-800/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  {modalMode === 'create' ? <Plus className="w-5 h-5" /> : <Pencil className="w-4.5 h-4.5" />}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white tracking-tight">
                    {modalMode === 'create' ? 'Tambah Instansi / OPD Baru' : 'Perbarui Data Instansi'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-gray-400">
                    {modalMode === 'create'
                      ? 'Daftarkan satuan kerja baru sebagai pelaksana teknis'
                      : `Perbarui data operasional untuk ${selectedDept?.code}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                title="Tutup Modal"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              
              {/* Nama Instansi */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Nama Lengkap Instansi <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Dinas Sosial Kabupaten"
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 hover:bg-slate-50/80 focus:bg-white dark:focus:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-600/10 transition-all"
                />
                {formErrors.name && <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.name}</p>}
              </div>

              {/* Status & Klasifikasi Unit (2 Kolom) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Klasifikasi Unit (Halaman Master Data)
                  </label>
                  <select
                    value={formData.unit_type}
                    onChange={(e) => setFormData({ ...formData, unit_type: e.target.value })}
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 hover:bg-slate-50/80 focus:bg-white dark:focus:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 focus:outline-none cursor-pointer"
                  >
                    <option value="dinas">Dinas Teknis</option>
                    <option value="satuan_opd">Satuan & Badan OPD</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Status Operasional
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 hover:bg-slate-50/80 focus:bg-white dark:focus:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 focus:outline-none cursor-pointer"
                  >
                    <option value="active">Aktif (Siaga Menerima Kasus)</option>
                    <option value="inactive">Non-aktif (Ditangguhkan)</option>
                  </select>
                </div>
              </div>

              {/* Penanggung Jawab / PIC */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Pejabat / Penanggung Jawab (PIC Satgas)
                </label>
                <input
                  type="text"
                  value={formData.head_officer}
                  onChange={(e) => setFormData({ ...formData, head_officer: e.target.value })}
                  placeholder="Contoh: Drs. H. Mulyadi, M.Si"
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 hover:bg-slate-50/80 focus:bg-white dark:focus:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-600/10 transition-all"
                />
              </div>

              {/* Kontak Telepon & Email (2 Kolom) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Nomor Telepon / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={formData.contact_phone}
                    onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                    placeholder="Contoh: 0812-3456-7890"
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 hover:bg-slate-50/80 focus:bg-white dark:focus:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-600/10 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Email Resmi Dinas
                  </label>
                  <input
                    type="email"
                    value={formData.contact_email}
                    onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                    placeholder="Contoh: dinas@sipemas.go.id"
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 hover:bg-slate-50/80 focus:bg-white dark:focus:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-600/10 transition-all"
                  />
                  {formErrors.contact_email && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.contact_email}</p>
                  )}
                </div>
              </div>

              {/* Wilayah Layanan / Cakupan */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Wilayah Layanan / Cakupan
                </label>
                <input
                  type="text"
                  value={formData.service_area}
                  onChange={(e) => setFormData({ ...formData, service_area: e.target.value })}
                  placeholder="Contoh: 26 Kecamatan Kab. Sumedang"
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              {/* Alamat Kantor & Deskripsi */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Alamat Kantor / Posko Teknis
                </label>
                <input
                  type="text"
                  value={formData.office_address}
                  onChange={(e) => setFormData({ ...formData, office_address: e.target.value })}
                  placeholder="Contoh: Jl. Prabu Gajah Agung No. 15, Sumedang Utara"
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Deskripsi Tugas Pokok (Tupoksi)
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Ruang lingkup penanganan laporan instansi ini..."
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs text-slate-900 dark:text-white resize-none focus:outline-none"
                />
              </div>

              {/* Modal Buttons */}
              <div className="pt-4 border-t border-slate-200 dark:border-gray-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-gray-800 hover:bg-slate-200/80 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 active:scale-95 transition-all shadow-md shadow-teal-600/20 cursor-pointer"
                >
                  {modalMode === 'create' ? 'Simpan Instansi Baru' : 'Perbarui Instansi'}
                </button>
              </div>

            </form>

          </div>
        </div>,
        document.body
      )}

      {/* ==============================================================
          MODAL: KONFIRMASI SIMPAN / PERBARUI INSTANSI
         ============================================================== */}
      <ConfirmActionModal
        isOpen={Boolean(pendingSubmit)}
        onClose={() => setPendingSubmit(null)}
        onConfirm={handleConfirmSubmit}
        variant={pendingSubmit?.mode === 'create' ? 'success' : 'info'}
        icon={pendingSubmit?.mode === 'create' ? Plus : Pencil}
        badgeLabel={pendingSubmit?.mode === 'create' ? 'Tambah Instansi' : 'Perbarui Instansi'}
        title={
          pendingSubmit?.mode === 'create'
            ? 'Simpan Instansi / OPD Baru?'
            : 'Simpan Perubahan Data Instansi?'
        }
        description={
          pendingSubmit?.mode === 'create'
            ? 'Satuan kerja baru akan ditambahkan ke direktori OPD dan siap menerima disposisi laporan.'
            : 'Perubahan data profil dan kontak instansi akan langsung diperbarui di sistem.'
        }
        details={
          pendingSubmit
            ? [
                { label: 'Kode OPD', value: pendingSubmit.payload.code, mono: true },
                { label: 'Nama Instansi', value: pendingSubmit.payload.name },
                { label: 'Status', value: pendingSubmit.payload.status === 'active' ? 'Aktif' : 'Non-aktif' }
              ]
            : []
        }
        confirmLabel={pendingSubmit?.mode === 'create' ? 'Ya, Simpan Instansi' : 'Ya, Perbarui Data'}
      />

      {/* ==============================================================
          MODAL: KONFIRMASI UBAH STATUS INSTANSI
         ============================================================== */}
      <ConfirmActionModal
        isOpen={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleConfirmToggleStatus}
        variant={toggleTarget?.status === 'active' ? 'warning' : 'success'}
        icon={Power}
        badgeLabel="Ubah Status Instansi"
        title={
          toggleTarget?.status === 'active'
            ? 'Nonaktifkan Instansi / OPD?'
            : 'Aktifkan Kembali Instansi / OPD?'
        }
        description={
          toggleTarget?.status === 'active'
            ? 'Instansi yang dinonaktifkan akan ditangguhkan sementara dari penerimaan disposisi laporan baru.'
            : 'Instansi akan kembali siaga dan dapat menerima disposisi laporan pengaduan masyarakat.'
        }
        details={
          toggleTarget
            ? [
                { label: 'Kode OPD', value: toggleTarget.code, mono: true },
                { label: 'Nama Instansi', value: toggleTarget.name },
                {
                  label: 'Perubahan Status',
                  value: toggleTarget.status === 'active' ? 'Aktif → Non-aktif' : 'Non-aktif → Aktif'
                }
              ]
            : []
        }
        warningText={
          toggleTarget?.status === 'active' && toggleTarget?.active_cases > 0
            ? `Instansi ini masih memiliki ${toggleTarget.active_cases} kasus aktif di lapangan. Pastikan koordinasi penanganan tetap berjalan.`
            : null
        }
        confirmLabel={toggleTarget?.status === 'active' ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan'}
      />

      {/* ==============================================================
          MODAL: KONFIRMASI HAPUS INSTANSI (TERSTANDAR UI/UX)
         ============================================================== */}
      <ConfirmActionModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        variant="danger"
        icon={Trash2}
        badgeLabel="Hapus Instansi"
        title="Hapus Instansi / OPD?"
        description="Data satuan kerja ini akan disembunyikan dari direktori aktif (soft delete) tanpa menghapus riwayat pengaduan terkait."
        details={
          deleteTarget
            ? [
                { label: 'Kode OPD', value: deleteTarget.code, mono: true },
                { label: 'Nama Instansi', value: deleteTarget.name },
                { label: 'Kasus Aktif', value: `${deleteTarget.active_cases || 0} Kasus` }
              ]
            : []
        }
        warningText={
          deleteTarget?.active_cases > 0
            ? `Perhatian: Instansi ini memiliki ${deleteTarget.active_cases} kasus aktif. Riwayat data tetap terjaga melalui soft delete, namun pastikan koordinasi lapangan tetap berjalan.`
            : 'Data akan diarsipkan menggunakan soft delete sehingga jejak riwayat di database tetap terjaga.'
        }
        confirmLabel="Ya, Hapus Instansi"
      />

    </div>
  );
}
