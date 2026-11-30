import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Users,
  UserCheck,
  UserX,
  Search,
  Plus,
  Trash2,
  Pencil,
  X,
  AlertCircle,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Building2,
  FileText,
  BadgeCheck,
  Power
} from 'lucide-react';
import api from '../../../services/api';
import ConfirmActionModal from '../../../components/ui/ConfirmActionModal';
import TableSkeleton from '../../../components/ui/TableSkeleton';
import { formatDateDMY, formatDateTime } from '../../../utils/timeline';

export default function AdminUsersManager({ departments = [], onSwitchTab }) {
  const [users, setUsers] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Fetch real users from Database via API
  useEffect(() => {
    let isMounted = true;
    api.getAdminUsers()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setUsers(data);
        }
      })
      .catch((err) => console.log('Using default admin users cache:', err))
      .finally(() => {
        if (isMounted) setIsLoadingUsers(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit'
  const [selectedUser, setSelectedUser] = useState(null);

  // Confirmation States
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [pendingSubmit, setPendingSubmit] = useState(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  // Alert Notifications
  const [alertMessage, setAlertMessage] = useState(null);

  // Form State
  const initialForm = {
    name: '',
    nik: '',
    email: '',
    phone: '',
    role: 'officer',
    position: '',
    department: departments[0]?.code || 'BPBD',
    status: 'active',
    password: ''
  };
  const [formData, setFormData] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});

  const showAlert = (text, type = 'success') => {
    setAlertMessage({ text, type });
    setTimeout(() => setAlertMessage(null), 4000);
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setModalMode('create');
    setSelectedUser(null);
    setFormData({
      ...initialForm,
      department: departments[0]?.code || 'BPBD'
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (user) => {
    setModalMode('edit');
    setSelectedUser(user);
    setFormData({
      name: user.name || '',
      nik: user.nik === '-' ? '' : (user.nik || ''),
      email: user.email || '',
      phone: user.phone === '-' ? '' : (user.phone || ''),
      role: user.role || 'citizen',
      position: user.position || '',
      department: user.department && user.department !== '-' ? user.department : (departments[0]?.code || 'BPBD'),
      status: user.status || 'active',
      password: ''
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  // Validate Form
  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Nama lengkap wajib diisi.';
    if (!formData.nik.trim()) {
      errors.nik = 'NIK wajib diisi.';
    } else if (!/^\d{16}$/.test(formData.nik.trim())) {
      errors.nik = 'NIK harus berupa 16 digit angka.';
    }
    if (!formData.email.trim()) {
      errors.email = 'Email wajib diisi.';
    } else if (!/\S+@\S+\.\S+/.test(formData.email.trim())) {
      errors.email = 'Format email tidak valid.';
    }
    if (!formData.phone.trim()) errors.phone = 'Nomor telepon/WA wajib diisi.';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Create or Edit -> Buka Konfirmasi Sebelum Simpan
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setPendingSubmit({
      mode: modalMode,
      payload: {
        name: formData.name.trim(),
        nik: formData.nik.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        role: formData.role,
        position: formData.position.trim() || undefined,
        department: formData.role === 'officer' ? formData.department : '-',
        status: formData.status,
        password: formData.password || undefined
      }
    });
  };

  // Eksekusi Simpan Akun Setelah Konfirmasi
  const handleConfirmSubmit = async () => {
    if (!pendingSubmit) return;
    setIsConfirmLoading(true);

    try {
      if (pendingSubmit.mode === 'create') {
        const created = await api.createAdminUser(pendingSubmit.payload);
        setUsers([created, ...users.filter(u => u.id !== created.id)]);
        showAlert(`Akun pengguna ${created.name} berhasil ditambahkan!`, 'success');
      } else if (pendingSubmit.mode === 'edit' && selectedUser) {
        const updated = await api.updateAdminUser(selectedUser.id, pendingSubmit.payload);
        setUsers(users.map(u => u.id === selectedUser.id ? { ...u, ...updated } : u));
        showAlert(`Data akun ${updated.name || pendingSubmit.payload.name} berhasil diperbarui!`, 'success');
      }
      setPendingSubmit(null);
      setIsModalOpen(false);
    } catch (err) {
      console.error('Failed to save user:', err);
      showAlert(err.message || 'Gagal menyimpan data pengguna ke server.', 'error');
      setPendingSubmit(null);
    } finally {
      setIsConfirmLoading(false);
    }
  };

  // Delete Handler
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;

    // Safety check: protect main super admin
    if (deleteTarget.email === 'admin@sipemas.go.id') {
      showAlert('Akun Super Administrator Utama tidak dapat dihapus demi keamanan sistem.', 'error');
      setDeleteTarget(null);
      return;
    }

    setIsConfirmLoading(true);
    try {
      await api.deleteAdminUser(deleteTarget.id);
      setUsers(users.filter(u => u.id !== deleteTarget.id));
      showAlert(`Akun ${deleteTarget.name} berhasil dihapus dari sistem.`, 'success');
    } catch (err) {
      console.error('Failed to delete user:', err);
      showAlert(err.message || 'Gagal menghapus pengguna dari server.', 'error');
    } finally {
      setIsConfirmLoading(false);
      setDeleteTarget(null);
    }
  };

  // Request Toggle Status Aktif / Nonaktif -> Buka Konfirmasi
  const handleToggleStatus = (user) => {
    setToggleTarget(user);
  };

  // Eksekusi Toggle Status Setelah Konfirmasi
  const handleConfirmToggleStatus = async () => {
    if (!toggleTarget) return;
    const user = toggleTarget;
    const newStatus = user.status === 'active' ? 'inactive' : 'active';

    if (user.email === 'admin@sipemas.go.id' && newStatus === 'inactive') {
      showAlert('Akun Super Administrator Utama tidak dapat dinonaktifkan demi keamanan sistem.', 'error');
      setToggleTarget(null);
      return;
    }

    setIsConfirmLoading(true);
    try {
      const updated = await api.updateAdminUser(user.id, { ...user, status: newStatus });
      setUsers(users.map(u => u.id === user.id ? { ...u, ...updated, status: newStatus, updated_at: updated?.updated_at || new Date().toISOString() } : u));
      showAlert(`Status akun ${user.name} diubah menjadi ${newStatus === 'active' ? 'Aktif' : 'Non-Aktif'}.`, 'success');
    } catch (err) {
      console.error('Failed to toggle user status:', err);
      showAlert(err.message || 'Gagal mengubah status akun di server.', 'error');
    } finally {
      setIsConfirmLoading(false);
      setToggleTarget(null);
    }
  };

  const getRoleLabel = (role) => {
    if (role === 'admin') return 'Administrator (Super Admin)';
    if (role === 'officer') return 'Petugas OPD Teknis';
    return 'Masyarakat (Warga)';
  };

  // Filtered List
  const filteredUsers = users.filter((u) => {
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    const matchStatus = statusFilter === 'all' || u.status === statusFilter;
    const matchSearch =
      search.trim() === '' ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.nik.includes(search) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.phone.includes(search);
    return matchRole && matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6 text-gray-800 dark:text-gray-100 font-sans">

      {/* Alert Notification Toast */}
      {alertMessage && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between transition-all animate-in fade-in duration-200 ${
            alertMessage.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {alertMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            <span>{alertMessage.text}</span>
          </div>
          <button
            onClick={() => setAlertMessage(null)}
            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-gray-900 p-5 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-gray-900 dark:text-white tracking-tight">Manajemen Akun & Hak Akses</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700">
              {users.length} Akun Terdaftar
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Kelola data otentikasi Super Administrator, Petugas Lapangan OPD, jabatan, status aktif, dan verifikasi NIK warga.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gray-900 dark:bg-blue-600 hover:bg-black dark:hover:bg-blue-500 transition-all shadow-xs cursor-pointer self-start sm:self-auto active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Akun Baru</span>
        </button>
      </div>

      {/* KPI Ringkas Pengguna */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Akun</span>
            <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">{users.length}</div>
            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
              {users.filter((u) => (u.status || 'active') === 'active').length} Akun Aktif
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Super Admin</span>
            <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
              {users.filter((u) => u.role === 'admin').length}
            </div>
            <p className="text-[10px] text-gray-400 mt-0.5">Pengelola pusat kendali</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-gray-800 text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Petugas OPD</span>
            <div className="text-2xl font-black text-teal-700 dark:text-teal-400 mt-1">
              {users.filter((u) => u.role === 'officer').length}
            </div>
            <p className="text-[10px] text-gray-400 mt-0.5">Terhubung ke Master OPD</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Akun Warga</span>
            <div className="text-2xl font-black text-sky-700 dark:text-sky-400 mt-1">
              {users.filter((u) => u.role === 'citizen').length}
            </div>
            <p className="text-[10px] text-gray-400 mt-0.5">Pelapor terverifikasi NIK</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-400 dark:text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIK 16 digit, email, atau nomor HP..."
            className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:bg-white dark:focus:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900/10 dark:focus:ring-blue-500/20 focus:border-gray-900 dark:focus:border-blue-500 transition-all"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex items-center gap-2.5 overflow-x-auto">
          {/* Role Filter */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">Peran:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-gray-900 dark:focus:ring-blue-500 cursor-pointer"
            >
              <option value="all">Semua Peran</option>
              <option value="admin">Administrator (Super Admin)</option>
              <option value="officer">Petugas OPD Teknis</option>
              <option value="citizen">Masyarakat (Warga)</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-gray-900 dark:focus:ring-blue-500 cursor-pointer"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Non-Aktif</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table (Clean White - Grey) */}
      {isLoadingUsers && users.length === 0 ? (
        <TableSkeleton
          headers={[
            'Identitas & Jabatan',
            'NIK (KTP)',
            'Kontak (Email & WA)',
            'Hak Akses (Role)',
            'Satuan Kerja / OPD',
            'Aktivitas Terkait',
            'Status Akun',
            'Created / Updated',
            'Aksi Manajemen'
          ]}
          rows={5}
          label="Memuat data pengguna..."
        />
      ) : (
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 dark:bg-gray-800/80 border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400 font-extrabold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Identitas & Jabatan</th>
                <th className="py-3.5 px-4">NIK (KTP)</th>
                <th className="py-3.5 px-4">Kontak (Email & WA)</th>
                <th className="py-3.5 px-4">Hak Akses (Role)</th>
                <th className="py-3.5 px-4">Satuan Kerja / OPD</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Aktivitas Terkait</th>
                <th className="py-3.5 px-4">Status Akun</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Created / Updated</th>
                <th className="py-3.5 px-6 text-right">Aksi Manajemen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-12 text-center text-gray-400 dark:text-gray-500">
                    <UserX className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                    <p className="font-semibold">Tidak ada akun yang sesuai dengan kriteria pencarian.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50/80 dark:hover:bg-gray-800/50 transition-colors">

                    {/* Nama & Avatar */}
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                          alt={user.name}
                          className="w-9 h-9 rounded-full object-cover border border-gray-200 dark:border-gray-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-gray-900 dark:text-white truncate flex items-center gap-1">
                            <span>{user.name}</span>
                            {user.is_verified && (
                              <BadgeCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" title="Email Terverifikasi" />
                            )}
                          </div>
                          <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                            {user.position || `ID #${user.id}`}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* NIK */}
                    <td className="py-3.5 px-4 font-mono font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">
                      {user.nik}
                    </td>

                    {/* Email & Phone */}
                    <td className="py-3.5 px-4 text-gray-600 dark:text-gray-300">
                      <div className="font-medium text-gray-900 dark:text-white">{user.email}</div>
                      <div className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">{user.phone}</div>
                    </td>

                    {/* Peran / Role */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {user.role === 'admin' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-gray-900 dark:bg-gray-700 text-white tracking-wider">
                          <ShieldCheck className="w-3 h-3 text-white" />
                          <span>Admin</span>
                        </span>
                      ) : user.role === 'officer' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700 tracking-wider">
                          <span>Petugas</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 tracking-wider">
                          <span>Warga</span>
                        </span>
                      )}
                    </td>

                    {/* Penugasan Dinas */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {user.department && user.department !== '-' ? (
                        <span
                          title={user.department_name || user.department}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/60 font-mono font-bold text-[11px]"
                        >
                          <Building2 className="w-3 h-3" />
                          <span>{user.department}</span>
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>

                    {/* Aktivitas Terkait Lintas Dashboard */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {user.role === 'officer' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                          <FileText className="w-3.5 h-3.5" />
                          <span>{user.assigned_active_cases || 0} Kasus OPD</span>
                        </span>
                      ) : user.role === 'citizen' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 dark:text-sky-400">
                          <FileText className="w-3.5 h-3.5" />
                          <span>{user.complaints_count || 0} Laporan</span>
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                          Pusat Kendali
                        </span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => handleToggleStatus(user)}
                        title="Klik untuk mengubah status aktif"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-all ${
                          user.status === 'active'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-300 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'active' ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                        <span>{user.status === 'active' ? 'Aktif' : 'Non-Aktif'}</span>
                      </button>
                    </td>

                    {/* Created / Updated */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="space-y-0.5 text-[11px]">
                        <div className="text-slate-700 dark:text-gray-300 font-medium" title={formatDateTime(user.created_at)}>
                          <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Dibuat:</span>
                          <span className="font-mono">{user.created_at ? formatDateDMY(user.created_at) : '-'}</span>
                        </div>
                        <div className="text-slate-500 dark:text-gray-400" title={formatDateTime(user.updated_at)}>
                          <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-gray-500 mr-1">Diubah:</span>
                          <span className="font-mono">{user.updated_at ? formatDateDMY(user.updated_at) : '-'}</span>
                        </div>
                      </div>
                    </td>

                    {/* Aksi */}
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 justify-end">
                        <button
                          onClick={() => handleToggleStatus(user)}
                          title={user.status === 'active' ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                          className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(user)}
                          title="Ubah Data Pengguna"
                          className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(user)}
                          title="Hapus Akun Pengguna"
                          className="p-1.5 rounded-lg text-slate-400 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* ==============================================================
          MODAL: TAMBAH / UBAH AKUN PENGGUNA (FULLSCREEN BACKDROP BLUR)
         ============================================================== */}
      {isModalOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] w-screen h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 dark:bg-black/80 backdrop-blur-md transition-all duration-200 animate-in fade-in overflow-y-auto">
          <div className="w-full max-w-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl shadow-2xl relative z-10 overflow-hidden ring-1 ring-black/5 animate-in zoom-in-95 duration-200 my-auto">

            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between bg-gray-50/80 dark:bg-gray-800/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gray-900 dark:bg-gray-700 text-white flex items-center justify-center shadow-xs shrink-0">
                  {modalMode === 'create' ? <Plus className="w-5 h-5" /> : <Pencil className="w-4.5 h-4.5" />}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-gray-900 dark:text-white tracking-tight">
                    {modalMode === 'create' ? 'Tambah Akun Pengguna Baru' : 'Ubah Data Akun Pengguna'}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {modalMode === 'create' ? 'Daftarkan hak akses administrator, dinas, atau warga' : `Perbarui data otentikasi untuk ${selectedUser?.name}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200/70 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                title="Tutup Modal"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4.5">

              {/* Nama Lengkap */}
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                  Nama Lengkap & Gelar <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Ramdhani, S.Kom., M.T."
                  className="w-full h-11 px-4 bg-gray-50/80 dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 focus:bg-white dark:focus:bg-gray-800 border border-gray-300 dark:border-gray-700 focus:border-gray-900 dark:focus:border-blue-500 rounded-xl text-xs font-medium text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-900/10 dark:focus:ring-blue-500/20 transition-all shadow-2xs"
                />
                {formErrors.name && <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 font-medium">{formErrors.name}</p>}
              </div>

              {/* NIK & Email (2 Kolom) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    NIK KTP (16 Digit) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={formData.nik}
                    onChange={(e) => setFormData({ ...formData, nik: e.target.value.replace(/\D/g, '') })}
                    placeholder="320410XXXXXXXXXX"
                    className="w-full h-11 px-4 bg-gray-50/80 dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 focus:bg-white dark:focus:bg-gray-800 border border-gray-300 dark:border-gray-700 focus:border-gray-900 dark:focus:border-blue-500 rounded-xl text-xs font-mono font-medium text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-900/10 dark:focus:ring-blue-500/20 transition-all shadow-2xs"
                  />
                  {formErrors.nik && <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 font-medium">{formErrors.nik}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Alamat Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="nama@sipemas.go.id"
                    className="w-full h-11 px-4 bg-gray-50/80 dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 focus:bg-white dark:focus:bg-gray-800 border border-gray-300 dark:border-gray-700 focus:border-gray-900 dark:focus:border-blue-500 rounded-xl text-xs font-medium text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-900/10 dark:focus:ring-blue-500/20 transition-all shadow-2xs"
                  />
                  {formErrors.email && <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 font-medium">{formErrors.email}</p>}
                </div>
              </div>

              {/* Nomor Telepon / WA & Jabatan (2 Kolom) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Nomor HP / WhatsApp Aktif <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Contoh: 081234567890"
                    className="w-full h-11 px-4 bg-gray-50/80 dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 focus:bg-white dark:focus:bg-gray-800 border border-gray-300 dark:border-gray-700 focus:border-gray-900 dark:focus:border-blue-500 rounded-xl text-xs font-medium text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-900/10 dark:focus:ring-blue-500/20 transition-all shadow-2xs"
                  />
                  {formErrors.phone && <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 font-medium">{formErrors.phone}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Jabatan / Unit Tugas
                  </label>
                  <input
                    type="text"
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    placeholder="Contoh: Komandan TRC / Verifikator"
                    className="w-full h-11 px-4 bg-gray-50/80 dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 focus:bg-white dark:focus:bg-gray-800 border border-gray-300 dark:border-gray-700 focus:border-gray-900 dark:focus:border-blue-500 rounded-xl text-xs font-medium text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-900/10 dark:focus:ring-blue-500/20 transition-all shadow-2xs"
                  />
                </div>
              </div>

              {/* Peran & Penugasan OPD (2 Kolom) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Hak Akses (Role)
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full h-11 px-3.5 bg-gray-50/80 dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 focus:bg-white dark:focus:bg-gray-800 border border-gray-300 dark:border-gray-700 focus:border-gray-900 dark:focus:border-blue-500 rounded-xl text-xs font-semibold text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900/10 dark:focus:ring-blue-500/20 transition-all cursor-pointer shadow-2xs"
                  >
                    <option value="officer">Petugas OPD Teknis</option>
                    <option value="admin">Administrator (Super Admin)</option>
                    <option value="citizen">Masyarakat / Pelapor</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                    Penugasan Satuan Dinas (Master OPD)
                  </label>
                  <select
                    value={formData.department}
                    disabled={formData.role !== 'officer'}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full h-11 px-3.5 bg-gray-50/80 dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 focus:bg-white dark:focus:bg-gray-800 border border-gray-300 dark:border-gray-700 focus:border-gray-900 dark:focus:border-blue-500 rounded-xl text-xs font-semibold text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900/10 dark:focus:ring-blue-500/20 transition-all cursor-pointer disabled:opacity-40 shadow-2xs"
                  >
                    {formData.role !== 'officer' ? (
                      <option value="-">- (Bukan Petugas Dinas)</option>
                    ) : departments.length > 0 ? (
                      departments.map((d) => (
                        <option key={d.id || d.code} value={d.code}>
                          {d.code} - {d.name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="BPBD">BPBD (Kebencanaan Daerah)</option>
                        <option value="PUPR">PUPR (Infrastruktur & Jalan)</option>
                        <option value="DLHK">DLHK (Lingkungan & Sampah)</option>
                        <option value="DISHUB">DISHUB (Penerangan & Lalin)</option>
                        <option value="DINKES">DINKES (Kesehatan 119)</option>
                        <option value="SATPOL-PP">SATPOL PP (Ketertiban Umum)</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {/* Status Keaktifan (Segmented Cards) */}
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-2">
                  Status Keaktifan Akun
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, status: 'active' })}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      formData.status === 'active'
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-500 dark:border-emerald-500 ring-2 ring-emerald-500/20 shadow-2xs'
                        : 'bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      formData.status === 'active' ? 'bg-emerald-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                    }`}>
                      <CheckCircle2 className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900 dark:text-white">Akun Aktif</div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400">Dapat login ke portal</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, status: 'inactive' })}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      formData.status === 'inactive'
                        ? 'bg-rose-50/70 dark:bg-rose-950/40 border-rose-500 dark:border-rose-500 ring-2 ring-rose-500/20 shadow-2xs'
                        : 'bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      formData.status === 'inactive' ? 'bg-rose-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                    }`}>
                      <UserX className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900 dark:text-white">Non-Aktif</div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400">Akses ditangguhkan</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white bg-gray-100 dark:bg-gray-800 hover:bg-gray-200/80 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-gray-900 dark:bg-blue-600 hover:bg-black dark:hover:bg-blue-500 active:scale-95 transition-all shadow-sm cursor-pointer"
                >
                  {modalMode === 'create' ? 'Simpan Akun Baru' : 'Perbarui Akun'}
                </button>
              </div>

            </form>

          </div>
        </div>,
        document.body
      )}

      {/* ==============================================================
          MODAL: KONFIRMASI SIMPAN / PERBARUI AKUN PENGGUNA
         ============================================================== */}
      <ConfirmActionModal
        isOpen={Boolean(pendingSubmit)}
        onClose={() => !isConfirmLoading && setPendingSubmit(null)}
        onConfirm={handleConfirmSubmit}
        isLoading={isConfirmLoading}
        variant={pendingSubmit?.mode === 'create' ? 'success' : 'info'}
        icon={pendingSubmit?.mode === 'create' ? Plus : Pencil}
        badgeLabel={pendingSubmit?.mode === 'create' ? 'Tambah Akun' : 'Perbarui Akun'}
        title={
          pendingSubmit?.mode === 'create'
            ? 'Simpan Akun Pengguna Baru?'
            : 'Simpan Perubahan Akun Pengguna?'
        }
        description={
          pendingSubmit?.mode === 'create'
            ? 'Akun pengguna baru akan dibuat dan dapat digunakan sesuai hak akses yang dipilih.'
            : 'Perubahan data identitas, hak akses, dan status akun akan langsung diterapkan.'
        }
        details={
          pendingSubmit
            ? [
                { label: 'Nama', value: pendingSubmit.payload.name },
                { label: 'Email', value: pendingSubmit.payload.email },
                { label: 'Hak Akses', value: getRoleLabel(pendingSubmit.payload.role) },
                { label: 'Status', value: pendingSubmit.payload.status === 'active' ? 'Aktif' : 'Non-Aktif' }
              ]
            : []
        }
        confirmLabel={pendingSubmit?.mode === 'create' ? 'Ya, Simpan Akun' : 'Ya, Perbarui Akun'}
      />

      {/* ==============================================================
          MODAL: KONFIRMASI UBAH STATUS AKUN PENGGUNA
         ============================================================== */}
      <ConfirmActionModal
        isOpen={Boolean(toggleTarget)}
        onClose={() => !isConfirmLoading && setToggleTarget(null)}
        onConfirm={handleConfirmToggleStatus}
        isLoading={isConfirmLoading}
        variant={toggleTarget?.status === 'active' ? 'warning' : 'success'}
        icon={toggleTarget?.status === 'active' ? UserX : UserCheck}
        badgeLabel="Ubah Status Akun"
        title={
          toggleTarget?.status === 'active'
            ? 'Nonaktifkan Akun Pengguna?'
            : 'Aktifkan Kembali Akun Pengguna?'
        }
        description={
          toggleTarget?.status === 'active'
            ? 'Akses login akun ini ke portal akan ditangguhkan sementara sampai diaktifkan kembali oleh administrator.'
            : 'Pengguna akan kembali dapat masuk dan menggunakan portal sesuai hak aksesnya.'
        }
        details={
          toggleTarget
            ? [
                { label: 'Nama Pengguna', value: toggleTarget.name },
                { label: 'Email', value: toggleTarget.email },
                { label: 'Hak Akses', value: getRoleLabel(toggleTarget.role) },
                {
                  label: 'Perubahan Status',
                  value: toggleTarget.status === 'active' ? 'Aktif → Non-Aktif' : 'Non-Aktif → Aktif'
                }
              ]
            : []
        }
        confirmLabel={toggleTarget?.status === 'active' ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan'}
      />

      {/* ==============================================================
          MODAL: KONFIRMASI HAPUS AKUN (TERSTANDAR UI/UX)
         ============================================================== */}
      <ConfirmActionModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isConfirmLoading && setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        isLoading={isConfirmLoading}
        variant="danger"
        icon={Trash2}
        badgeLabel="Hapus Akun"
        title="Hapus Akun Pengguna?"
        description="Akun pengguna ini akan dihapus secara soft delete sehingga tidak lagi dapat login, namun riwayat laporan tetap tersimpan."
        details={
          deleteTarget
            ? [
                { label: 'Nama Pengguna', value: deleteTarget.name },
                { label: 'Email', value: deleteTarget.email },
                { label: 'NIK', value: deleteTarget.nik, mono: true },
                { label: 'Hak Akses', value: getRoleLabel(deleteTarget.role) }
              ]
            : []
        }
        warningText="Sesi aktif akun akan dicabut otomatis, sementara data akun tetap diarsipkan di database (soft delete)."
        confirmLabel="Ya, Hapus Akun"
      />

    </div>
  );
}
