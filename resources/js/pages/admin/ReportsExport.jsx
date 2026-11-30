import React, { useState } from 'react';
import { FileSpreadsheet, Download, Printer, FileText, CheckCircle2, TrendingUp, Calendar, X } from 'lucide-react';
import ConfirmActionModal from '../../components/ui/ConfirmActionModal';

export default function AdminReportsExport({ complaints, departments }) {
  const [confirmAction, setConfirmAction] = useState(null); // 'print' | 'csv' | null
  const [toastMessage, setToastMessage] = useState(null);

  const resolvedCount = complaints.filter(c => c.status === 'resolved').length;
  const inProgressCount = complaints.filter(c => c.status === 'in_progress').length;
  const totalCount = complaints.length;
  const resolutionPercentage = totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;
  const exportFileName = `Rekap_Pengaduan_SIPEMAS_${new Date().toISOString().slice(0, 10)}.csv`;

  const showToast = (text) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const executePrint = () => {
    setConfirmAction(null);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const executeExportCSV = () => {
    const headers = "Kode Tiket,Judul,Kategori,Lokasi,Dinas,Status,Tanggal\n";
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = complaints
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
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", exportFileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setConfirmAction(null);
    showToast(`Rekapitulasi (${totalCount} laporan) berhasil diunduh ke ${exportFileName}.`);
  };

  return (
    <div className="space-y-6">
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
      
      {/* Top Banner */}
      <div className="p-6 bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Rekapitulasi & Laporan Berkala Pimpinan</h2>
          <p className="text-xs text-slate-500 dark:text-gray-400">Unduh data pengaduan masyarakat untuk bahan evaluasi kinerja dinas dan laporan pertanggungjawaban</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmAction('print')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-gray-300 bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 border border-slate-200 dark:border-gray-700 cursor-pointer transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Dokumen</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction('csv')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download Excel / CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Stats in Report */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-gray-900 p-5 rounded-3xl border border-slate-200/80 dark:border-gray-800 shadow-2xs">
          <span className="text-xs font-bold uppercase text-slate-400 dark:text-gray-400">Tingkat Penyelesaian (SLA)</span>
          <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{resolutionPercentage}%</div>
          <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-1">{resolvedCount} dari {totalCount} laporan tuntas</p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-3xl border border-slate-200/80 dark:border-gray-800 shadow-2xs">
          <span className="text-xs font-bold uppercase text-slate-400 dark:text-gray-400">Rata-rata Waktu Respon</span>
          <div className="text-3xl font-black text-teal-700 dark:text-teal-400 mt-1">3.2 Jam</div>
          <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-1">Standar Pelayanan Maksimal: 24 Jam</p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-3xl border border-slate-200/80 dark:border-gray-800 shadow-2xs">
          <span className="text-xs font-bold uppercase text-slate-400 dark:text-gray-400">Indeks Kepuasan Warga</span>
          <div className="text-3xl font-black text-sky-600 dark:text-sky-400 mt-1">4.8 / 5.0</div>
          <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-1">Berdasarkan ulasan pelapor</p>
        </div>
      </div>

      {/* Summary Table Preview */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">Preview Lembar Laporan Masuk Terakhir</h3>
          <span className="text-xs text-slate-400 dark:text-gray-500">Diperbarui secara real-time</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-gray-800/80 text-slate-400 dark:text-gray-400 font-bold uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-4">No. Tiket</th>
                <th className="py-2.5 px-4">Judul Aduan</th>
                <th className="py-2.5 px-4">Kategori</th>
                <th className="py-2.5 px-4">Dinas Terkait</th>
                <th className="py-2.5 px-4">Status Akhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
              {complaints.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-gray-800/50 transition-colors">
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-700 dark:text-white">{c.ticket_code}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-800 dark:text-gray-200 line-clamp-1">{c.title}</td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-gray-400">{c.category?.name || 'Umum'}</td>
                  <td className="py-2.5 px-4 text-teal-800 dark:text-teal-300 font-medium">{c.department?.name || 'Belum Disposisi'}</td>
                  <td className="py-2.5 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      c.status === 'resolved' 
                        ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60' 
                        : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                    }`}>
                      {c.status_label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Popup Konfirmasi Cetak / Unduh Laporan */}
      <ConfirmActionModal
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={confirmAction === 'print' ? executePrint : executeExportCSV}
        variant={confirmAction === 'print' ? 'info' : 'success'}
        icon={confirmAction === 'print' ? Printer : FileSpreadsheet}
        badgeLabel={confirmAction === 'print' ? 'Cetak Dokumen' : 'Unduh Rekapitulasi'}
        title={
          confirmAction === 'print'
            ? 'Cetak Dokumen Rekapitulasi?'
            : 'Unduh Rekapitulasi Excel / CSV?'
        }
        description={
          confirmAction === 'print'
            ? 'Dialog cetak browser akan dibuka untuk mencetak lembar laporan pertanggungjawaban pimpinan.'
            : 'Sistem akan menyiapkan dan mengunduh berkas CSV berisi seluruh data pengaduan yang terdata.'
        }
        details={
          confirmAction === 'print'
            ? [
                { label: 'Total Laporan', value: `${totalCount} Pengaduan` },
                { label: 'Tuntas / Proses', value: `${resolvedCount} Tuntas • ${inProgressCount} Proses` },
                { label: 'Rasio Penyelesaian', value: `${resolutionPercentage}%` }
              ]
            : [
                { label: 'Total Baris Data', value: `${totalCount} Pengaduan` },
                { label: 'Instansi OPD', value: `${departments?.length || 0} Instansi` },
                { label: 'Nama Berkas', value: exportFileName, mono: true }
              ]
        }
        confirmLabel={confirmAction === 'print' ? 'Ya, Cetak Sekarang' : 'Ya, Download CSV'}
      />

    </div>
  );
}
