import React, { useState } from 'react';
import { 
  Inbox, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Search, 
  Filter, 
  MapPin, 
  Clock, 
  Calendar, 
  ArrowUpRight, 
  ShieldAlert, 
  Building2, 
  Sparkles, 
  Check, 
  Copy, 
  ExternalLink, 
  Bell, 
  Eye, 
  Flame, 
  RefreshCw,
  UserCheck,
  X
} from 'lucide-react';
import ModalPortal from '../../../components/ui/ModalPortal';
import api from '../../../services/api';

export default function VerificationQueue({
  complaints,
  regions = [],
  onSelectComplaint,
  onOpenVerifyModal,
  onRejectComplaint,
  onSimulateComplaint,
  onSwitchTab,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterUrgency, setFilterUrgency] = useState('all'); // 'all' | 'emergency' | 'regular'
  const [filterDistrict, setFilterDistrict] = useState('all');
  const [copiedCode, setCopiedCode] = useState(null);
  const [rejectionModalItem, setRejectionModalItem] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionError, setRejectionError] = useState('');
  const [masterRejectionReasons, setMasterRejectionReasons] = useState([]);

  React.useEffect(() => {
    api.getAdminRejectionReasons()
      .then((data) => {
        if (Array.isArray(data)) {
          setMasterRejectionReasons(data.filter((r) => r.is_active !== false));
        }
      })
      .catch(() => {});
  }, []);

  // Ambil hanya aduan berstatus pending / perlu verifikasi (jangan masukkan yang sudah verified, rejected, in_progress, resolved)
  const pendingComplaints = complaints.filter((c) => {
    if (c.status === 'verified' || c.status === 'rejected' || c.status === 'in_progress' || c.status === 'resolved') {
      return false;
    }
    return (
      c.status === 'pending' || 
      c.status === 'submitted' ||
      c.status_label?.toLowerCase().includes('menunggu') ||
      c.status_label?.toLowerCase().includes('ditinjau') ||
      c.status_label?.toLowerCase().includes('baru')
    );
  });

  // Filter pencarian dan dropdown
  const filteredQueue = pendingComplaints.filter((item) => {
    // Filter Urgensi
    if (filterUrgency === 'emergency' && !item.is_emergency) return false;
    if (filterUrgency === 'regular' && item.is_emergency) return false;

    // Filter Kecamatan
    if (filterDistrict !== 'all') {
      const targetLower = filterDistrict.toLowerCase();
      const districtLabel = typeof item.district === 'string' ? item.district : item.district?.name;
      const matchDistrict =
        (districtLabel && districtLabel.toLowerCase() === targetLower) ||
        (item.region && item.region.toLowerCase().includes(targetLower)) ||
        (item.location_name && item.location_name.toLowerCase().includes(targetLower));
      if (!matchDistrict) return false;
    }

    // Filter Query Search
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchText = 
        item.ticket_code?.toLowerCase().includes(q) ||
        item.title?.toLowerCase().includes(q) ||
        item.location_name?.toLowerCase().includes(q) ||
        item.author_display?.toLowerCase().includes(q) ||
        item.category?.name?.toLowerCase().includes(q);
      if (!matchText) return false;
    }

    return true;
  });

  const emergencyCount = pendingComplaints.filter((c) => c.is_emergency).length;
  const regularCount = pendingComplaints.length - emergencyCount;

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleConfirmReject = (e) => {
    e.preventDefault();
    if (!rejectionModalItem) return;
    if (!rejectionReason.trim()) {
      setRejectionError('Mohon cantumkan alasan penolakan aduan terlebih dahulu.');
      return;
    }

    if (onRejectComplaint) {
      onRejectComplaint(rejectionModalItem.id, rejectionReason.trim());
    }
    setRejectionModalItem(null);
    setRejectionReason('');
    setRejectionError('');
  };

  return (
    <div className="space-y-6">
      {/* 2. STAT KARTU RINGKAS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Menunggu Validasi</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center">
              <Inbox className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-gray-900 dark:text-white mt-2">
            {pendingComplaints.length}
          </div>
          <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold">
            Memerlukan aksi respon cepat
          </span>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Siaga Bencana</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600 mt-2">
            {emergencyCount}
          </div>
          <span className="text-[10px] text-rose-600 font-bold">
            Prioritas Level Siaga 1
          </span>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Laporan Reguler</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-blue-600 mt-2">
            {regularCount}
          </div>
          <span className="text-[10px] text-blue-600 font-bold">
            SLA Standar 24-48 Jam
          </span>
        </div>

        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Rasio Akurasi</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2">
            99.2%
          </div>
          <span className="text-[10px] text-emerald-700 font-bold">
            Validasi tepat sasaran
          </span>
        </div>
      </div>

      {/* 3. FILTER DAN SEARCH BAR */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari no. tiket, nama warga, jalan, atau kata kunci..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20 text-gray-900 dark:text-white"
          />
        </div>

        {/* Filter Urgensi */}
        <div className="flex items-center gap-2">
          <select
            value={filterUrgency}
            onChange={(e) => setFilterUrgency(e.target.value)}
            className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300 focus:outline-none cursor-pointer"
          >
            <option value="all">Semua Tingkat Urgensi</option>
            <option value="emergency">🚨 Darurat Bencana Saja</option>
            <option value="regular">Reguler / Non-Darurat</option>
          </select>

          {/* Filter Kecamatan (Dinamis dari Master Wilayah) */}
          <select
            value={filterDistrict}
            onChange={(e) => setFilterDistrict(e.target.value)}
            className="px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300 focus:outline-none cursor-pointer"
          >
            <option value="all">Semua Wilayah Sumedang</option>
            {regions.length > 0 ? (
              regions
                .filter((r) => r.status !== 'inactive')
                .map((r) => (
                  <option key={r.id || r.code} value={r.name}>
                    Kec. {r.name}
                  </option>
                ))
            ) : (
              <>
                <option value="Sumedang Selatan">Kec. Sumedang Selatan</option>
                <option value="Sumedang Utara">Kec. Sumedang Utara</option>
                <option value="Jatinangor">Kec. Jatinangor</option>
                <option value="Tanjungsari">Kec. Tanjungsari</option>
                <option value="Cimalaka">Kec. Cimalaka</option>
                <option value="Pamulihan">Kec. Pamulihan</option>
                <option value="Situraja">Kec. Situraja</option>
                <option value="Jatigede">Kec. Jatigede</option>
                <option value="Tomo">Kec. Tomo</option>
                <option value="Buahdua">Kec. Buahdua</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* 4. DAFTAR ANTREAN VERIFIKASI */}
      {filteredQueue.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-800 p-12 text-center shadow-2xs space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Semua Laporan Warga Telah Terverifikasi!
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Saat ini tidak ada laporan yang mengantre validasi. Anda dapat menekan tombol simulasi di bawah untuk menguji notifikasi kedatangan laporan baru.
            </p>
          </div>
          {onSimulateComplaint && (
            <button
              onClick={onSimulateComplaint}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span>Simulasikan Aduan Baru Masuk</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQueue.map((item) => (
            <div
              key={item.id}
              className={`bg-white dark:bg-gray-900 rounded-2xl border transition-all duration-200 p-5 shadow-2xs hover:shadow-md ${
                item.is_emergency
                  ? 'border-rose-300 dark:border-rose-900/60 bg-rose-50/20 dark:bg-rose-950/10'
                  : 'border-gray-200 dark:border-gray-800 hover:border-amber-300 dark:hover:border-amber-700'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                
                {/* Kolom Kiri: Detail Aduan */}
                <div className="flex items-start gap-4 flex-1">
                  {/* Foto Thumbnail */}
                  <div className="relative shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                    <img
                      src={item.thumbnail || item.before_image || 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=400&q=80'}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute bottom-1 right-1 bg-black/60 backdrop-blur-xs text-white text-[9px] px-1 py-0.5 rounded font-medium">
                      Foto Bukti
                    </div>
                  </div>

                  {/* Konten Teks */}
                  <div className="space-y-2 flex-1 min-w-0">
                    {/* Header Chips */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1 font-mono text-xs font-bold text-gray-900 dark:text-gray-100 bg-gray-100 dark:bg-gray-800 px-2.5 py-0.5 rounded-lg border border-gray-200 dark:border-gray-700">
                        <span>{item.ticket_code}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.ticket_code)}
                          title="Salin No. Tiket"
                          className="text-gray-400 hover:text-gray-700 cursor-pointer"
                        >
                          {copiedCode === item.ticket_code ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      {item.is_emergency && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase bg-rose-600 text-white flex items-center gap-1 shadow-2xs">
                          <Flame className="w-3 h-3 animate-pulse" />
                          SIAGA DARURAT
                        </span>
                      )}

                      <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        {item.status_label || 'Perlu Verifikasi'}
                      </span>

                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                        {item.category?.name || 'Umum'}
                      </span>
                    </div>

                    {/* Judul Masalah */}
                    <h3 
                      onClick={() => onSelectComplaint(item)}
                      className="text-base font-bold text-gray-900 dark:text-white hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer transition-colors leading-snug"
                    >
                      {item.title}
                    </h3>

                    {/* Deskripsi */}
                    <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>

                    {/* Metadata: Pelapor, Lokasi, Waktu */}
                    <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-[11px] text-gray-500 dark:text-gray-400 pt-1">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-teal-600" />
                        <span className="font-medium text-gray-700 dark:text-gray-300">{item.location_name}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        <span>{item.incident_date || 'Hari ini'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Usulan OPD: <strong className="text-gray-700 dark:text-gray-300">{item.department?.name || 'BPBD / PUPR Sumedang'}</strong></span>
                      </div>
                      <div>
                        Oleh: <span className="font-semibold text-gray-700 dark:text-gray-300">{item.author_display || 'Warga'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Kolom Kanan: Tombol Aksi Triage */}
                <div className="flex lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 border-gray-100 dark:border-gray-800 shrink-0">
                  <button
                    onClick={() => onOpenVerifyModal(item)}
                    className="w-full lg:w-44 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verifikasi & Disposisi</span>
                  </button>

                  <button
                    onClick={() => onSelectComplaint(item)}
                    className="w-full lg:w-44 px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 font-semibold text-xs border border-gray-200 dark:border-gray-700 transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Periksa Detail</span>
                  </button>

                  <button
                    onClick={() => {
                      setRejectionModalItem(item);
                      setRejectionReason('');
                    }}
                    className="w-full lg:w-44 px-4 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Tolak / Hoaks</span>
                  </button>
                </div>

              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. MODAL PENOLAKAN CEPAT (PORTAL MENUTUPI SELURUH LAYAR TERMASUK SIDEBAR & HEADER) */}
      <ModalPortal isOpen={Boolean(rejectionModalItem)}>
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setRejectionModalItem(null);
              setRejectionError('');
            }
          }}
          className="fixed inset-0 z-[9999] bg-slate-950/65 dark:bg-black/80 backdrop-blur-md flex items-center justify-center p-4 modal-backdrop-enter"
        >
          <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-gray-800 overflow-hidden modal-panel-enter ring-1 ring-black/10">
            <div className="h-1.5 w-full bg-gradient-to-r from-rose-500 via-rose-600 to-red-600" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/70 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-gray-900 dark:text-white tracking-tight">Tolak Pengaduan Masuk</h3>
                    <p className="text-[11px] font-mono text-rose-600 dark:text-rose-400 font-semibold">{rejectionModalItem?.ticket_code}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRejectionModalItem(null);
                    setRejectionError('');
                  }}
                  aria-label="Tutup modal"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                Apakah Anda yakin ingin menolak tiket <strong className="font-mono text-gray-900 dark:text-white">{rejectionModalItem?.ticket_code}</strong>? Warga pelapor akan menerima notifikasi alasan penolakan ini.
              </div>

              <form onSubmit={handleConfirmReject} className="space-y-3">
                {masterRejectionReasons.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase mb-1.5">
                      Pilih Alasan Baku (Master Data)
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          setRejectionReason(e.target.value);
                          if (rejectionError) setRejectionError('');
                        }
                      }}
                      className="w-full h-10 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-800 dark:text-gray-200 cursor-pointer"
                    >
                      <option value="">-- Pilih Cepat Alasan Penolakan Baku --</option>
                      {masterRejectionReasons.map((r) => (
                        <option key={r.id} value={r.title}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase mb-1.5">
                    Alasan Penolakan / Klarifikasi <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => {
                      setRejectionReason(e.target.value);
                      if (rejectionError) setRejectionError('');
                    }}
                    placeholder="Contoh: Lokasi tidak jelas / Foto tidak sesuai kondisi lapangan / Hoaks / Sudah selesai ditangani sebelumnya..."
                    className={`w-full p-3 bg-gray-50 dark:bg-gray-800 border rounded-xl text-xs focus:outline-none focus:ring-2 text-gray-900 dark:text-white resize-none ${
                      rejectionError
                        ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500/30'
                        : 'border-gray-200 dark:border-gray-700 focus:ring-rose-500/20'
                    }`}
                  />
                  {rejectionError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold mt-1">
                      {rejectionError}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRejectionModalItem(null);
                      setRejectionError('');
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 transition-all cursor-pointer"
                  >
                    Konfirmasi Tolak Aduan
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </ModalPortal>

    </div>
  );
}
