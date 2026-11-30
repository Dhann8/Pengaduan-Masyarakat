import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  Wrench, 
  XCircle, 
  AlertTriangle, 
  Eye, 
  Edit3, 
  Building2, 
  Trash2,
  Download,
  FileSpreadsheet,
  X
} from 'lucide-react';
import ConfirmActionModal from '../../../components/ui/ConfirmActionModal';

export default function AdminComplaintsManager({
  complaints,
  categories = [],
  isLoading = false,
  onSelectComplaint,
  onOpenVerifyModal,
  onOpenProgressModal,
  onDeleteComplaint,
  filterStatus: externalFilterStatus,
  setFilterStatus: externalSetFilterStatus,
  filterUrgency: externalFilterUrgency,
  setFilterUrgency: externalSetFilterUrgency
}) {
  const [localFilterStatus, setLocalFilterStatus] = useState('all');
  const filterStatus = externalFilterStatus !== undefined ? externalFilterStatus : localFilterStatus;
  const setFilterStatus = externalSetFilterStatus || setLocalFilterStatus;
  const [localFilterUrgency, setLocalFilterUrgency] = useState('all');
  const filterUrgency = externalFilterUrgency !== undefined ? externalFilterUrgency : localFilterUrgency;
  const setFilterUrgency = externalSetFilterUrgency || setLocalFilterUrgency;
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isExportConfirmOpen, setIsExportConfirmOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (text) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Filter complaints
  const filtered = complaints.filter((item) => {
    const isPending = 
      item.status === 'pending' || 
      item.status === 'submitted' ||
      item.status_label?.toLowerCase().includes('menunggu') || 
      item.status_label?.toLowerCase().includes('ditinjau');

    const matchStatus = 
      filterStatus === 'all' || 
      item.status === filterStatus ||
      (filterStatus === 'pending' && isPending);

    const matchCategory = 
      filterCategory === 'all' || 
      item.category?.slug === filterCategory || 
      item.category?.id === filterCategory;

    const itemUrgencyCode = item.urgency?.code || (item.is_emergency ? 'emergency' : 'medium');
    const matchUrgency =
      filterUrgency === 'all' ||
      itemUrgencyCode === filterUrgency;

    const query = searchQuery.trim().toLowerCase();
    const matchSearch =
      query === '' ||
      item.ticket_code?.toLowerCase().includes(query) ||
      item.title?.toLowerCase().includes(query) ||
      item.location_name?.toLowerCase().includes(query) ||
      item.department?.name?.toLowerCase().includes(query);

    return matchStatus && matchCategory && matchUrgency && matchSearch;
  });

  const exportFileName = `Data_Pengaduan_SIPEMAS_${new Date().toISOString().slice(0, 10)}.csv`;

  const handleConfirmExportCSV = () => {
    const headers = 'Kode Tiket,Judul,Kategori,Lokasi,Dinas,Status,Tanggal\n';
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filtered
      .map((c) =>
        [
          c.ticket_code,
          c.title,
          c.category?.name || 'Umum',
          c.location_name,
          c.department?.name || 'Belum Disposisi',
          c.status_label || c.status,
          c.incident_date
        ]
          .map(escapeCsv)
          .join(',')
      )
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', exportFileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setIsExportConfirmOpen(false);
    showToast(`${filtered.length} data pengaduan berhasil diekspor ke ${exportFileName}.`);
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 shadow-xs overflow-hidden">
      {toastMessage && (
        <div className="fixed top-6 right-6 z-[120] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border bg-emerald-50 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800 modal-panel-enter">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-500 hover:text-emerald-800 dark:hover:text-emerald-200 ml-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      
      {/* Top Action & Filter Bar */}
      <div className="p-6 border-b border-slate-100 dark:border-gray-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative w-full lg:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari tiket, judul masalah, atau dinas..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:bg-white dark:focus:bg-gray-800 transition-all font-medium"
          />
        </div>

        {/* Filters & Export */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Select */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-gray-300 focus:bg-white dark:focus:bg-gray-800 cursor-pointer"
          >
            <option value="all">Semua Status Pengaduan</option>
            <option value="pending">Menunggu Verifikasi (Baru)</option>
            <option value="verified">Terverifikasi</option>
            <option value="in_progress">Sedang Diproses</option>
            <option value="resolved">Tuntas Ditangani</option>
            <option value="rejected">Ditolak</option>
          </select>

          {/* Urgency Select */}
          <select
            value={filterUrgency}
            onChange={(e) => setFilterUrgency(e.target.value)}
            className={`px-3.5 py-2 border rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              filterUrgency !== 'all'
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                : 'bg-slate-50 dark:bg-gray-800 border-slate-200 dark:border-gray-700 text-slate-700 dark:text-gray-300 focus:bg-white dark:focus:bg-gray-800'
            }`}
          >
            <option value="all">Semua Tingkat Urgensi</option>
            <option value="emergency">Siaga 1 Bencana & Darurat</option>
            <option value="high">Prioritas Tinggi (Kritis)</option>
            <option value="medium">Prioritas Sedang (Standar)</option>
            <option value="low">Prioritas Ringan (Pemeliharaan)</option>
          </select>

          {/* Category Select (Dinamis dari Master Kategori) */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-gray-300 focus:bg-white dark:focus:bg-gray-800 cursor-pointer"
          >
            <option value="all">Semua Kategori</option>
            {categories.length > 0 ? (
              categories.map((cat) => (
                <option key={cat.id || cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))
            ) : (
              <>
                <option value="bencana-alam">Bencana Alam & Darurat</option>
                <option value="infrastruktur">Jalan & Jembatan</option>
                <option value="lingkungan-hidup">Kebersihan Lingkungan</option>
                <option value="fasilitas-umum">Fasilitas Umum</option>
              </>
            )}
          </select>

          {/* Quick Export CSV Button */}
          <button
            type="button"
            onClick={() => setIsExportConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-gray-300 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 border border-slate-200 dark:border-gray-700 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
        </div>

      </div>

      {/* Complaints Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-gray-800/80 border-b border-slate-200/70 dark:border-gray-700 text-slate-400 dark:text-gray-400 font-extrabold uppercase tracking-wider text-[10px]">
              <th className="py-3.5 px-6">Kode Tiket</th>
              <th className="py-3.5 px-4">Pengaduan & Foto</th>
              <th className="py-3.5 px-4">Kategori</th>
              <th className="py-3.5 px-4">Lokasi Kejadian</th>
              <th className="py-3.5 px-4">Dinas Penanggung Jawab</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4">Dukungan</th>
              <th className="py-3.5 px-6 text-right">Aksi Manajemen</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
            {isLoading && complaints.length === 0 ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={`skeleton-complaint-${idx}`}>
                  <td className="py-4 px-6">
                    <div className="h-3.5 w-24 rounded-full skeleton-shimmer" />
                    <div className="h-2.5 w-16 rounded-full skeleton-shimmer mt-1.5 opacity-70" />
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl skeleton-shimmer shrink-0" />
                      <div className="space-y-1.5 flex-1">
                        <div className="h-3.5 w-40 rounded-full skeleton-shimmer" />
                        <div className="h-2.5 w-28 rounded-full skeleton-shimmer opacity-70" />
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4"><div className="h-5 w-24 rounded-full skeleton-shimmer" /></td>
                  <td className="py-4 px-4"><div className="h-3.5 w-32 rounded-full skeleton-shimmer" /></td>
                  <td className="py-4 px-4"><div className="h-3.5 w-28 rounded-full skeleton-shimmer" /></td>
                  <td className="py-4 px-4"><div className="h-5 w-24 rounded-full skeleton-shimmer" /></td>
                  <td className="py-4 px-4"><div className="h-3.5 w-10 rounded-full skeleton-shimmer" /></td>
                  <td className="py-4 px-6 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <span className="w-7 h-7 rounded-lg skeleton-shimmer" />
                      <span className="w-7 h-7 rounded-lg skeleton-shimmer" />
                      <span className="w-7 h-7 rounded-lg skeleton-shimmer" />
                    </div>
                  </td>
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan="8" className="py-14 text-center text-slate-400 dark:text-gray-500 font-medium">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <span className="text-sm font-bold text-gray-600 dark:text-gray-300">Tidak ada data laporan yang sesuai filter.</span>
                    {(filterStatus !== 'all' || filterCategory !== 'all' || searchQuery) && (
                      <button
                        onClick={() => { setFilterStatus('all'); setFilterCategory('all'); setSearchQuery(''); }}
                        className="mt-1 px-3 py-1.5 rounded-lg text-xs font-bold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/40 border border-blue-200 dark:border-blue-800 cursor-pointer transition-colors"
                      >
                        Tampilkan Semua Data Pengajuan ({complaints.length})
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-gray-800/50 transition-colors">
                  
                  {/* Kode Tiket & Waktu */}
                  <td className="py-4 px-6 font-mono font-bold text-slate-800 dark:text-white whitespace-nowrap">
                    <div>{item.ticket_code}</div>
                    <div className="text-[10px] text-slate-400 dark:text-gray-500 font-sans font-medium">{item.incident_date}</div>
                  </td>

                  {/* Judul & Thumbnail Foto */}
                  <td className="py-4 px-4 max-w-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl overflow-hidden bg-slate-100 dark:bg-gray-800 shrink-0 border border-slate-200 dark:border-gray-700">
                        <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <div 
                          onClick={() => onSelectComplaint(item)}
                          className="font-bold text-slate-900 dark:text-white hover:text-teal-700 dark:hover:text-teal-400 cursor-pointer line-clamp-1 text-xs"
                        >
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-gray-400 line-clamp-1 mt-0.5">
                          Pelapor: <strong className="font-semibold text-slate-700 dark:text-gray-200">{item.author_display}</strong>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Kategori Badge */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      item.category?.is_disaster 
                        ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60' 
                        : 'bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-300'
                    }`}>
                      {item.category?.is_disaster && <AlertTriangle className="w-3 h-3 text-rose-600 dark:text-rose-400" />}
                      {item.category?.name || 'Umum'}
                    </span>
                  </td>

                  {/* Lokasi */}
                  <td className="py-4 px-4 max-w-xs">
                    <div className="text-slate-800 dark:text-gray-200 font-medium line-clamp-1">{item.location_name}</div>
                    <div className="text-[10px] text-teal-600 dark:text-teal-400 font-medium">{item.district ? `${item.district} &bull; ` : ''}Kab. Sumedang</div>
                  </td>

                  {/* Dinas Penanggung Jawab */}
                  <td className="py-4 px-4 max-w-xs">
                    <div className="flex items-center gap-1.5 text-teal-800 dark:text-teal-300 font-semibold">
                      <Building2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                      <span className="line-clamp-1">{item.department?.name || 'Belum Disposisi'}</span>
                    </div>
                  </td>

                  {/* Status Badge */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      item.status === 'resolved' ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60' :
                      item.status === 'in_progress' ? 'bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60' :
                      item.status === 'pending' ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60' :
                      item.status === 'rejected' ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60' : 'bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-gray-300'
                    }`}>
                      {item.status === 'resolved' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      {item.status_label || (item.status === 'pending' ? 'Perlu Verifikasi' : item.status)}
                    </span>
                  </td>

                  {/* Dukungan Warga */}
                  <td className="py-4 px-4 whitespace-nowrap font-semibold text-slate-600 dark:text-gray-400">
                    ❤️ {item.support_count}
                  </td>

                  {/* Aksi */}
                  <td className="py-4 px-6 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => onOpenVerifyModal(item)}
                        className="p-1.5 rounded-lg text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-gray-800 border border-slate-200 dark:border-gray-700 transition-colors cursor-pointer"
                        title="Verifikasi & Disposisi"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onOpenProgressModal(item)}
                        className="p-1.5 rounded-lg text-teal-700 dark:text-teal-300 hover:text-teal-900 dark:hover:text-teal-100 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/40 border border-teal-200 dark:border-teal-800/60 transition-colors cursor-pointer"
                        title="Update Progres Lapangan"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onSelectComplaint(item)}
                        className="p-1.5 rounded-lg text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/40 border border-sky-200 dark:border-sky-800/60 transition-colors cursor-pointer"
                        title="Lihat Detail Lengkap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteComplaint(item.id)}
                        className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-gray-700 transition-colors cursor-pointer"
                        title="Hapus Laporan (Spam)"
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

      {/* Table Footer */}
      <div className="p-4 border-t border-slate-100 dark:border-gray-800 bg-slate-50 dark:bg-gray-800/50 flex items-center justify-between text-xs text-slate-500 dark:text-gray-400">
        <span>Menampilkan <strong>{filtered.length}</strong> dari {complaints.length} laporan pengaduan</span>
        <span>SIPEMAS Multi-Agency Verification Engine</span>
      </div>

      {/* Popup Konfirmasi Ekspor CSV */}
      <ConfirmActionModal
        isOpen={isExportConfirmOpen}
        onClose={() => setIsExportConfirmOpen(false)}
        onConfirm={handleConfirmExportCSV}
        variant="success"
        icon={FileSpreadsheet}
        badgeLabel="Ekspor Data"
        title="Ekspor Data Pengaduan ke CSV?"
        description="Sistem akan mengunduh berkas CSV berisi daftar pengaduan sesuai filter yang sedang aktif saat ini."
        details={[
          { label: 'Jumlah Data', value: `${filtered.length} Laporan` },
          { label: 'Nama Berkas', value: exportFileName, mono: true }
        ]}
        confirmLabel="Ya, Unduh CSV"
      />

    </div>
  );
}
