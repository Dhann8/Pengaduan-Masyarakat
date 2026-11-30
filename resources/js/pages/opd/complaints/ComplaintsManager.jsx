import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Wrench,
  Flame,
  MapPin,
  Eye,
  Play,
  ClipboardCheck,
  Phone,
  LayoutGrid,
  List,
  AlertCircle
} from 'lucide-react';
import { formatDateTime } from '../../../utils/timeline';

export default function OpdComplaintsManager({
  assignments = [],
  onSelectComplaint,
  onStartProgress,
  onUpdateProgress,
  statusFilter = 'all',
  setStatusFilter,
  searchQuery = '',
  setSearchQuery,
  departmentName = 'Dinas Terkait'
}) {
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'
  const [emergencyOnly, setEmergencyOnly] = useState(false);

  const filteredItems = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();

    return assignments.filter((item) => {
      // Filter Status
      if (statusFilter === 'todo' && !['verified', 'pending', 'submitted'].includes(item.status)) return false;
      if (statusFilter === 'doing' && item.status !== 'in_progress') return false;
      if (statusFilter === 'done' && !['resolved', 'closed'].includes(item.status)) return false;
      if (statusFilter === 'emergency' && !item.is_emergency) return false;
      if (statusFilter !== 'all' && !['todo', 'doing', 'done', 'emergency'].includes(statusFilter)) {
        if (item.status !== statusFilter) return false;
      }

      // Filter Darurat checkbox
      if (emergencyOnly && !item.is_emergency) return false;

      // Filter Search
      if (q) {
        const matches = [
          item.ticket_code,
          item.title,
          item.location_name,
          item.author_display,
          item.description,
          item.category?.name
        ].some((val) => String(val || '').toLowerCase().includes(q));
        if (!matches) return false;
      }

      return true;
    });
  }, [assignments, statusFilter, emergencyOnly, searchQuery]);

  return (
    <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200/80 dark:border-gray-800 shadow-xs overflow-hidden">
      {/* Top Filter & Action Bar */}
      <div className="p-4 sm:p-6 border-b border-gray-100 dark:border-gray-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full lg:w-96">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor tiket, judul masalah, atau lokasi..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:bg-white dark:focus:bg-gray-800 transition-all font-medium"
          />
        </div>

        {/* Filters & View Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Select */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300 focus:bg-white dark:focus:bg-gray-800 cursor-pointer"
          >
            <option value="all">Semua Status Penugasan</option>
            <option value="todo">Belum Dikerjakan (Baru)</option>
            <option value="doing">Sedang Dikerjakan</option>
            <option value="done">Tuntas Ditangani</option>
            <option value="emergency">Khusus Siaga Bencana</option>
          </select>

          {/* Emergency Toggle Filter */}
          <button
            type="button"
            onClick={() => setEmergencyOnly(!emergencyOnly)}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
              emergencyOnly
                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:text-gray-900'
            }`}
          >
            <Flame className={`w-3.5 h-3.5 ${emergencyOnly ? 'text-rose-600' : 'text-gray-400'}`} />
            <span>Kasus Darurat</span>
          </button>

          {/* Toggle Table vs Grid View */}
          <div className="hidden sm:flex items-center gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-2xs' : 'text-gray-400 hover:text-gray-700'
              }`}
              title="Tampilan Tabel"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'cards' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-2xs' : 'text-gray-400 hover:text-gray-700'
              }`}
              title="Tampilan Kartu"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content: Table or Cards */}
      {filteredItems.length === 0 ? (
        <div className="p-12 text-center text-gray-400">
          <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-60 text-gray-400" />
          <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300">Tidak ada penugasan yang sesuai filter</h4>
          <p className="text-xs text-gray-400 mt-1">Coba sesuaikan kata kunci pencarian atau ganti status filter di atas.</p>
        </div>
      ) : viewMode === 'table' ? (
        /* TABLE VIEW */
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4 sm:px-6">Tiket & Kasus</th>
                <th className="py-3.5 px-4">Lokasi & Kategori</th>
                <th className="py-3.5 px-4">Pelapor & Kontak</th>
                <th className="py-3.5 px-4">Tanggal Masuk</th>
                <th className="py-3.5 px-4">Status Penanganan</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Aksi Petugas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-medium">
              {filteredItems.map((c) => {
                const isTodo = c.status === 'verified' || c.status === 'pending' || c.status === 'submitted';
                const isDoing = c.status === 'in_progress';
                const isDone = ['resolved', 'closed'].includes(c.status);

                return (
                  <tr key={c.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50 transition-colors">
                    {/* Tiket & Judul */}
                    <td className="py-3.5 px-4 sm:px-6 max-w-xs">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span className="font-mono text-xs font-bold text-gray-800 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-md border border-gray-200 dark:border-gray-700">
                          {c.ticket_code}
                        </span>
                        {c.is_emergency && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 flex items-center gap-1">
                            <Flame className="w-2.5 h-2.5" /> Darurat
                          </span>
                        )}
                      </div>
                      <div 
                        onClick={() => onSelectComplaint(c)}
                        className="font-bold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer line-clamp-1" 
                        title={c.title}
                      >
                        {c.title}
                      </div>
                    </td>

                    {/* Lokasi & Kategori */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1 text-gray-700 dark:text-gray-300 truncate max-w-xs" title={c.location_name}>
                        <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="truncate">{c.location_name || '-'}</span>
                      </div>
                      <div className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                        {c.category?.name || 'Infrastruktur'}
                      </div>
                    </td>

                    {/* Pelapor & Kontak */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-gray-800 dark:text-gray-200">
                        {c.author_display || 'Warga'}
                      </div>
                      {c.reporter_phone && (
                        <a
                          href={`https://wa.me/${c.reporter_phone.replace(/^0/, '62').replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline mt-0.5 font-semibold"
                        >
                          <Phone className="w-3 h-3 shrink-0" />
                          <span>{c.reporter_phone}</span>
                        </a>
                      )}
                    </td>

                    {/* Tanggal */}
                    <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400 text-[11px] whitespace-nowrap">
                      {formatDateTime(c.created_at)}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                        isDone
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          : isDoing
                            ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                            : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                      }`}>
                        {isDone ? <CheckCircle2 className="w-3 h-3" /> : isDoing ? <Wrench className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        <span>{isDone ? 'Selesai' : isDoing ? 'Sedang Dikerjakan' : (c.status === 'pending' || c.status === 'submitted' ? 'Menunggu Verifikasi' : 'Belum Dikerjakan')}</span>
                      </span>
                    </td>

                    {/* Tombol Aksi */}
                    <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onSelectComplaint(c)}
                          className="p-1.5 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                          title="Lihat Detail & Riwayat Lengkap"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {isTodo && (
                          <button
                            onClick={() => onStartProgress(c)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 cursor-pointer flex items-center gap-1 shadow-2xs"
                            title="Mulai Pekerjaan Lapangan"
                          >
                            <Play className="w-3 h-3" />
                            <span>Mulai</span>
                          </button>
                        )}

                        {isDoing && (
                          <button
                            onClick={() => onUpdateProgress(c)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer flex items-center gap-1 shadow-2xs"
                            title="Perbarui Progres & Bukti Lapangan"
                          >
                            <ClipboardCheck className="w-3 h-3" />
                            <span>Update</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* CARDS GRID VIEW */
        <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((c) => {
            const isTodo = c.status === 'verified';
            const isDoing = c.status === 'in_progress';
            const isDone = ['resolved', 'closed'].includes(c.status);

            return (
              <div key={c.id} className="p-4 rounded-2xl bg-gray-50/70 dark:bg-gray-800/60 border border-gray-200/90 dark:border-gray-800 flex flex-col justify-between gap-3 hover:shadow-xs transition-shadow">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-800 px-2 py-0.5 rounded-md border border-gray-200 dark:border-gray-700">
                        {c.ticket_code}
                      </span>
                      {c.is_emergency && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 flex items-center gap-1">
                          <Flame className="w-3 h-3" /> Darurat
                        </span>
                      )}
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      isDone
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : isDoing
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {isDone ? 'Selesai' : isDoing ? 'Sedang Dikerjakan' : 'Belum Dikerjakan'}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-gray-900 dark:text-white line-clamp-2">
                    {c.title}
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                    {c.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-gray-200/70 dark:border-gray-800 flex items-center justify-between gap-2 text-xs">
                  <div className="text-[11px] text-gray-500 truncate max-w-[180px]">
                    {c.location_name || '-'}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onSelectComplaint(c)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 cursor-pointer"
                    >
                      Detail
                    </button>
                    {isTodo && (
                      <button
                        onClick={() => onStartProgress(c)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 cursor-pointer flex items-center gap-1"
                      >
                        <Play className="w-3 h-3" /> Mulai
                      </button>
                    )}
                    {isDoing && (
                      <button
                        onClick={() => onUpdateProgress(c)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer flex items-center gap-1"
                      >
                        <ClipboardCheck className="w-3 h-3" /> Update
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer Count */}
      <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
        <span>Menampilkan <strong>{filteredItems.length}</strong> dari total <strong>{assignments.length}</strong> penugasan dinas</span>
        <span className="text-[11px]">Terhubung langsung ke basis data Admin Utama</span>
      </div>
    </div>
  );
}
