import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus,
  Pencil,
  X,
  Search,
  CheckSquare,
  Square,
  MapPin,
  Layers,
  Home,
  Compass
} from 'lucide-react';

const COLOR_PRESETS = [
  { hex: '#3b82f6', label: 'Biru' },
  { hex: '#0ea5e9', label: 'Langit' },
  { hex: '#10b981', label: 'Emerald' },
  { hex: '#f59e0b', label: 'Amber' },
  { hex: '#8b5cf6', label: 'Violet' },
  { hex: '#ec4899', label: 'Pink' },
  { hex: '#ef4444', label: 'Merah' },
  { hex: '#14b8a6', label: 'Teal' }
];

// =========================================================================
// MODAL 1: KLUSTER WILAYAH (+ BULK ASSIGN KECAMATAN)
// =========================================================================
export function ClusterFormModal({
  isOpen,
  mode,
  initialData,
  allDistricts = [],
  isSubmittingDisabled = false,
  onClose,
  onRequestSubmit
}) {
  const [formData, setFormData] = useState({
    name: '',
    subtitle: '',
    color: '#3b82f6',
    is_active: true,
    district_ids: []
  });
  const [districtSearch, setDistrictSearch] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialData) {
      setFormData({
        name: initialData.name || '',
        subtitle: initialData.subtitle || '',
        color: initialData.color || '#3b82f6',
        is_active: initialData.is_active !== false,
        district_ids: Array.isArray(initialData.district_ids) ? initialData.district_ids.map(Number) : []
      });
    } else {
      setFormData({
        name: '',
        subtitle: '',
        color: '#3b82f6',
        is_active: true,
        district_ids: []
      });
    }
    setDistrictSearch('');
    setErrors({});
  }, [isOpen, mode, initialData]);

  const filteredDistricts = useMemo(() => {
    const q = districtSearch.trim().toLowerCase();
    if (!q) return allDistricts;
    return allDistricts.filter(
      (d) =>
        d.name?.toLowerCase().includes(q) ||
        d.kemendagri_code?.toLowerCase().includes(q) ||
        d.cluster_name?.toLowerCase().includes(q)
    );
  }, [allDistricts, districtSearch]);

  if (!isOpen || typeof document === 'undefined') return null;

  const toggleDistrict = (id) => {
    const numId = Number(id);
    setFormData((prev) => ({
      ...prev,
      district_ids: prev.district_ids.includes(numId)
        ? prev.district_ids.filter((item) => item !== numId)
        : [...prev.district_ids, numId]
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!formData.name.trim()) nextErrors.name = 'Nama kluster wilayah wajib diisi.';
    if (!/^#[0-9a-fA-F]{3,8}$/.test(formData.color.trim())) {
      nextErrors.color = 'Gunakan format warna hex yang valid (contoh: #3b82f6).';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onRequestSubmit({
      name: formData.name.trim(),
      subtitle: formData.subtitle.trim(),
      color: formData.color.trim(),
      is_active: formData.is_active,
      district_ids: formData.district_ids
    });
  };

  const newlyMovedCount = formData.district_ids.filter((id) => {
    const dist = allDistricts.find((d) => Number(d.id) === Number(id));
    return dist && (!initialData || Number(dist.region_cluster_id) !== Number(initialData.id));
  }).length;

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmittingDisabled) onClose();
      }}
      className="fixed inset-0 z-[9998] w-screen h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 dark:bg-black/80 backdrop-blur-md overflow-y-auto modal-backdrop-enter"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-3xl shadow-2xl relative z-10 overflow-hidden ring-1 ring-black/5 modal-panel-enter my-auto">
        <div className="px-6 py-5 border-b border-slate-200 dark:border-gray-800 flex items-center justify-between bg-slate-50/80 dark:bg-gray-800/80">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl text-white flex items-center justify-center shadow-xs shrink-0"
              style={{ backgroundColor: formData.color || '#0ea5e9' }}
            >
              {mode === 'create' ? <Plus className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white tracking-tight">
                {mode === 'create' ? 'Tambah Kluster Wilayah Baru' : 'Ubah Kluster & Bulk Assign Kecamatan'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-gray-400">
                {mode === 'create'
                  ? 'Kelompokkan wilayah strategis untuk halaman Sebaran Wilayah'
                  : `Kelola profil kluster & pindahkan beberapa kecamatan sekaligus ke ${initialData?.name}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-gray-700 transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Nama Kluster <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: Wilayah Barat"
                className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none"
              />
              {errors.name && <p className="text-[11px] text-rose-600 mt-1 font-medium">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Status Kluster
              </label>
              <select
                value={formData.is_active ? 'active' : 'inactive'}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
                className="w-full h-11 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 focus:outline-none cursor-pointer"
              >
                <option value="active">Aktif</option>
                <option value="inactive">Non-aktif</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Sub-judul / Deskripsi Singkat
            </label>
            <input
              type="text"
              value={formData.subtitle}
              onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
              placeholder="Contoh: Pendidikan & Jalur Cadas Pangeran"
              className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Warna Badge / Aksen Kluster
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_PRESETS.map((preset) => {
                const selected = formData.color.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setFormData({ ...formData, color: preset.hex })}
                    title={preset.label}
                    className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                      selected ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-gray-900 scale-110' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                );
              })}
              <div className="flex items-center gap-1.5 ml-1">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(formData.color) ? formData.color : '#3b82f6'}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-gray-700 cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-24 h-8 px-2.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-lg text-[11px] font-mono text-slate-800 dark:text-gray-200"
                />
              </div>
            </div>
            {errors.color && <p className="text-[11px] text-rose-600 mt-1 font-medium">{errors.color}</p>}
          </div>

          {/* Bulk Assign Kecamatan ke Kluster */}
          {allDistricts.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-gray-800 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-gray-200 uppercase tracking-wider">
                    Bulk Assign Kecamatan ke Kluster Ini
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-gray-400">
                    Centang kecamatan yang ingin dimasukkan/dipindahkan sekaligus ke kluster ini ({formData.district_ids.length} dipilih
                    {newlyMovedCount > 0 ? `, ${newlyMovedCount} akan dipindahkan` : ''}).
                  </p>
                </div>
                <div className="relative w-full sm:w-52">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={districtSearch}
                    onChange={(e) => setDistrictSearch(e.target.value)}
                    placeholder="Cari kecamatan..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-[11px] text-slate-800 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="max-h-52 overflow-y-auto p-2.5 rounded-2xl bg-slate-50/80 dark:bg-gray-800/50 border border-slate-200 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {filteredDistricts.map((dist) => {
                  const checked = formData.district_ids.includes(Number(dist.id));
                  const belongsElsewhere =
                    initialData && Number(dist.region_cluster_id) !== Number(initialData.id);
                  return (
                    <button
                      key={dist.id}
                      type="button"
                      onClick={() => toggleDistrict(dist.id)}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                        checked
                          ? 'bg-teal-50/90 dark:bg-teal-950/50 border-teal-300 dark:border-teal-700 text-teal-900 dark:text-teal-200'
                          : 'bg-white dark:bg-gray-900 border-slate-200/80 dark:border-gray-700/80 text-slate-700 dark:text-gray-300 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{dist.name}</div>
                          <div className="text-[10px] text-slate-400 dark:text-gray-500 font-mono truncate">
                            {dist.kemendagri_code}
                            {belongsElsewhere ? ` • saat ini: ${dist.cluster_name}` : ''}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-gray-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-gray-300 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 cursor-pointer"
            >
              {mode === 'create' ? 'Simpan Kluster' : 'Perbarui Kluster'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

// =========================================================================
// MODAL 2: KECAMATAN (districts)
// =========================================================================
export function DistrictFormModal({
  isOpen,
  mode,
  initialData,
  clusters = [],
  isSubmittingDisabled = false,
  onClose,
  onRequestSubmit
}) {
  const [formData, setFormData] = useState({
    region_cluster_id: '',
    kemendagri_code: '',
    name: '',
    latitude: '',
    longitude: '',
    is_active: true
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialData) {
      setFormData({
        region_cluster_id: String(initialData.region_cluster_id || ''),
        kemendagri_code: initialData.kemendagri_code || '',
        name: initialData.name || '',
        latitude: initialData.latitude !== null && initialData.latitude !== undefined ? String(initialData.latitude) : '',
        longitude: initialData.longitude !== null && initialData.longitude !== undefined ? String(initialData.longitude) : '',
        is_active: initialData.is_active !== false
      });
    } else {
      setFormData({
        region_cluster_id: clusters[0]?.id ? String(clusters[0].id) : '',
        kemendagri_code: '',
        name: '',
        latitude: '',
        longitude: '',
        is_active: true
      });
    }
    setErrors({});
  }, [isOpen, mode, initialData, clusters]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!formData.region_cluster_id) nextErrors.region_cluster_id = 'Kluster wilayah wajib dipilih.';
    if (!formData.kemendagri_code.trim()) nextErrors.kemendagri_code = 'Kode Kemendagri wajib diisi (contoh: 32.11.15).';
    if (!formData.name.trim()) nextErrors.name = 'Nama kecamatan wajib diisi.';
    if (formData.latitude !== '' && (isNaN(Number(formData.latitude)) || Number(formData.latitude) < -90 || Number(formData.latitude) > 90)) {
      nextErrors.latitude = 'Latitude harus berupa angka antara -90 hingga 90.';
    }
    if (formData.longitude !== '' && (isNaN(Number(formData.longitude)) || Number(formData.longitude) < -180 || Number(formData.longitude) > 180)) {
      nextErrors.longitude = 'Longitude harus berupa angka antara -180 hingga 180.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const cluster = clusters.find((c) => String(c.id) === String(formData.region_cluster_id));
    onRequestSubmit({
      region_cluster_id: Number(formData.region_cluster_id),
      cluster_name: cluster?.name || '-',
      kemendagri_code: formData.kemendagri_code.trim(),
      name: formData.name.trim(),
      latitude: formData.latitude !== '' ? Number(formData.latitude) : null,
      longitude: formData.longitude !== '' ? Number(formData.longitude) : null,
      is_active: formData.is_active
    });
  };

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmittingDisabled) onClose();
      }}
      className="fixed inset-0 z-[9998] w-screen h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 dark:bg-black/80 backdrop-blur-md overflow-y-auto modal-backdrop-enter"
    >
      <div className="w-full max-w-lg bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-3xl shadow-2xl relative z-10 overflow-hidden ring-1 ring-black/5 modal-panel-enter my-auto">
        <div className="px-6 py-5 border-b border-slate-200 dark:border-gray-800 flex items-center justify-between bg-slate-50/80 dark:bg-gray-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-xs shrink-0">
              {mode === 'create' ? <Plus className="w-5 h-5" /> : <MapPin className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white tracking-tight">
                {mode === 'create' ? 'Tambah Kecamatan Baru' : 'Perbarui Data Kecamatan'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-gray-400">
                Pemetaan kecamatan ke kluster wilayah & centroid koordinat peta
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-gray-700 transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Kluster Wilayah <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.region_cluster_id}
                onChange={(e) => setFormData({ ...formData, region_cluster_id: e.target.value })}
                className="w-full h-11 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 focus:outline-none cursor-pointer"
              >
                <option value="">-- Pilih Kluster --</option>
                {clusters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.region_cluster_id && <p className="text-[11px] text-rose-600 mt-1 font-medium">{errors.region_cluster_id}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Kode Kemendagri <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.kemendagri_code}
                onChange={(e) => setFormData({ ...formData, kemendagri_code: e.target.value })}
                placeholder="Contoh: 32.11.15"
                className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs font-mono font-semibold text-slate-900 dark:text-white focus:outline-none"
              />
              {errors.kemendagri_code && <p className="text-[11px] text-rose-600 mt-1 font-medium">{errors.kemendagri_code}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Nama Kecamatan <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: Jatinangor"
                className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none"
              />
              {errors.name && <p className="text-[11px] text-rose-600 mt-1 font-medium">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Status
              </label>
              <select
                value={formData.is_active ? 'active' : 'inactive'}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
                className="w-full h-11 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 focus:outline-none cursor-pointer"
              >
                <option value="active">Aktif</option>
                <option value="inactive">Non-aktif</option>
              </select>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-gray-800/60 border border-slate-200/80 dark:border-gray-700 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-gray-300">
              <Compass className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Titik Koordinat Pusat / Centroid (Fallback GPS Warga)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-gray-400 uppercase mb-1">
                  Latitude
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formData.latitude}
                  onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                  placeholder="-6.9311000"
                  className="w-full h-10 px-3.5 bg-white dark:bg-gray-900 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none"
                />
                {errors.latitude && <p className="text-[11px] text-rose-600 mt-1">{errors.latitude}</p>}
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-gray-400 uppercase mb-1">
                  Longitude
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formData.longitude}
                  onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                  placeholder="107.7725000"
                  className="w-full h-10 px-3.5 bg-white dark:bg-gray-900 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none"
                />
                {errors.longitude && <p className="text-[11px] text-rose-600 mt-1">{errors.longitude}</p>}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-gray-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-gray-300 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 cursor-pointer"
            >
              {mode === 'create' ? 'Simpan Kecamatan' : 'Perbarui Kecamatan'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

// =========================================================================
// MODAL 3: DESA / KELURAHAN (villages)
// =========================================================================
export function VillageFormModal({
  isOpen,
  mode,
  initialData,
  districts = [],
  defaultDistrictId = '',
  isSubmittingDisabled = false,
  onClose,
  onRequestSubmit
}) {
  const [formData, setFormData] = useState({
    district_id: '',
    kemendagri_code: '',
    name: '',
    type: 'Desa',
    postal_code: '',
    is_active: true
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialData) {
      setFormData({
        district_id: String(initialData.district_id || ''),
        kemendagri_code: initialData.kemendagri_code || '',
        name: initialData.name || '',
        type: initialData.type || 'Desa',
        postal_code: initialData.postal_code || '',
        is_active: initialData.is_active !== false
      });
    } else {
      setFormData({
        district_id: defaultDistrictId && defaultDistrictId !== 'all'
          ? String(defaultDistrictId)
          : (districts[0]?.id ? String(districts[0].id) : ''),
        kemendagri_code: '',
        name: '',
        type: 'Desa',
        postal_code: '',
        is_active: true
      });
    }
    setErrors({});
  }, [isOpen, mode, initialData, districts, defaultDistrictId]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!formData.district_id) nextErrors.district_id = 'Kecamatan wajib dipilih.';
    if (!formData.kemendagri_code.trim()) nextErrors.kemendagri_code = 'Kode Kemendagri wajib diisi (contoh: 32.11.15.2001).';
    if (!formData.name.trim()) nextErrors.name = 'Nama desa/kelurahan wajib diisi.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const dist = districts.find((d) => String(d.id) === String(formData.district_id));
    onRequestSubmit({
      district_id: Number(formData.district_id),
      district_name: dist?.name || '-',
      kemendagri_code: formData.kemendagri_code.trim(),
      name: formData.name.trim(),
      type: formData.type,
      postal_code: formData.postal_code.trim(),
      is_active: formData.is_active
    });
  };

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmittingDisabled) onClose();
      }}
      className="fixed inset-0 z-[9998] w-screen h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 dark:bg-black/80 backdrop-blur-md overflow-y-auto modal-backdrop-enter"
    >
      <div className="w-full max-w-lg bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 rounded-3xl shadow-2xl relative z-10 overflow-hidden ring-1 ring-black/5 modal-panel-enter my-auto">
        <div className="px-6 py-5 border-b border-slate-200 dark:border-gray-800 flex items-center justify-between bg-slate-50/80 dark:bg-gray-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
              {mode === 'create' ? <Plus className="w-5 h-5" /> : <Home className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white tracking-tight">
                {mode === 'create' ? 'Tambah Desa / Kelurahan Baru' : 'Perbarui Data Desa / Kelurahan'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-gray-400">
                Melengkapi pilihan lokasi detail pada formulir pengaduan warga
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-gray-700 transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Kecamatan <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.district_id}
                onChange={(e) => setFormData({ ...formData, district_id: e.target.value })}
                className="w-full h-11 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 focus:outline-none cursor-pointer"
              >
                <option value="">-- Pilih Kecamatan --</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    Kec. {d.name} ({d.kemendagri_code})
                  </option>
                ))}
              </select>
              {errors.district_id && <p className="text-[11px] text-rose-600 mt-1 font-medium">{errors.district_id}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Kode Kemendagri <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.kemendagri_code}
                onChange={(e) => setFormData({ ...formData, kemendagri_code: e.target.value })}
                placeholder="Contoh: 32.11.15.2001"
                className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs font-mono font-semibold text-slate-900 dark:text-white focus:outline-none"
              />
              {errors.kemendagri_code && <p className="text-[11px] text-rose-600 mt-1 font-medium">{errors.kemendagri_code}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Nama Desa / Kelurahan <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Contoh: Cikeruh"
              className="w-full h-11 px-4 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 focus:border-teal-600 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none"
            />
            {errors.name && <p className="text-[11px] text-rose-600 mt-1 font-medium">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Jenis Wilayah <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['Desa', 'Kelurahan'].map((t) => (
                  <label
                    key={t}
                    className={`h-11 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold cursor-pointer transition-all ${
                      formData.type === t
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                        : 'border-slate-200 dark:border-gray-700 bg-slate-50 dark:bg-gray-800 text-slate-600 dark:text-gray-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="village_type"
                      value={t}
                      checked={formData.type === t}
                      onChange={() => setFormData({ ...formData, type: t })}
                      className="sr-only"
                    />
                    <span>{t}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Kode Pos
              </label>
              <input
                type="text"
                value={formData.postal_code}
                onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                placeholder="45363"
                maxLength={10}
                className="w-full h-11 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Status Operasional
            </label>
            <select
              value={formData.is_active ? 'active' : 'inactive'}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
              className="w-full h-11 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-300 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 focus:outline-none cursor-pointer"
            >
              <option value="active">Aktif (Tampil di Form Warga)</option>
              <option value="inactive">Non-aktif</option>
            </select>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-gray-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-gray-300 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 cursor-pointer"
            >
              {mode === 'create' ? 'Simpan Desa/Kelurahan' : 'Perbarui Data'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
