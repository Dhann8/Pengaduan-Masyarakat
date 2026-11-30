import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  FileText,
  CheckCircle2,
  Calendar,
  Building2,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { formatDateTime } from '../../utils/timeline';

export default function OpdReportsExport({
  assignments = [],
  counts = { todo: 0, doing: 0, done: 0, emergency: 0, total: 0 },
  departmentName = 'Dinas Terkait',
  departmentCode = 'OPD',
  currentUser
}) {
  const [reportStatus, setReportStatus] = useState('all');

  const filteredData = React.useMemo(() => {
    if (reportStatus === 'all') return assignments;
    if (reportStatus === 'resolved') return assignments.filter((c) => ['resolved', 'closed'].includes(c.status));
    return assignments.filter((c) => c.status === reportStatus);
  }, [assignments, reportStatus]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const headers = 'Kode Tiket,Judul Aduan,Kategori,Lokasi,Pelapor,Status,Tanggal Masuk\n';
    const rows = filteredData.map((c) =>
      `"${c.ticket_code}","${(c.title || '').replace(/"/g, '""')}","${c.category?.name || '-'}","${(c.location_name || '').replace(/"/g, '""')}","${c.author_display || 'Warga'}","${c.status_label || c.status}","${formatDateTime(c.created_at)}"`
    ).join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Rekap_Tugas_${departmentCode}_SIPEMAS_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Actions */}
      <div className="p-6 bg-white dark:bg-gray-900 rounded-3xl border border-gray-200/90 dark:border-gray-800 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
              DOKUMEN RESMI {departmentCode}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
            Rekapitulasi Pelaporan Kinerja {departmentName}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Unduh rekapitulasi penanganan tugas untuk pelaporan resmi kepada pimpinan dan pengarsipan dinas.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / PDF</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor CSV / Excel</span>
          </button>
        </div>
      </div>

      {/* Filter & Summary Card */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800">
          <div className="text-[11px] font-bold text-gray-400 uppercase">Total Tugas Masuk</div>
          <div className="text-xl font-black text-gray-900 dark:text-white mt-1">{counts.total} Dokumen</div>
        </div>
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800">
          <div className="text-[11px] font-bold text-gray-400 uppercase">Tuntas Diselesaikan</div>
          <div className="text-xl font-black text-emerald-600 mt-1">{counts.done} Kasus</div>
        </div>
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800">
          <div className="text-[11px] font-bold text-gray-400 uppercase">Sedang Ditangani</div>
          <div className="text-xl font-black text-indigo-600 mt-1">{counts.doing} Kasus</div>
        </div>
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800">
          <div className="text-[11px] font-bold text-gray-400 uppercase">Menunggu Tindakan</div>
          <div className="text-xl font-black text-amber-600 mt-1">{counts.todo} Kasus</div>
        </div>
      </div>

      {/* Tabel Dokumen Siap Cetak */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200/90 dark:border-gray-800 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            Daftar Berita Acara Rekapitulasi ({filteredData.length} Data)
          </h3>
          <select
            value={reportStatus}
            onChange={(e) => setReportStatus(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-xs font-bold text-gray-700 dark:text-gray-300"
          >
            <option value="all">Semua Status</option>
            <option value="verified">Belum Dikerjakan</option>
            <option value="in_progress">Sedang Dikerjakan</option>
            <option value="resolved">Tuntas Ditangani</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 text-gray-500 uppercase tracking-wider text-[10px] font-bold">
                <th className="py-3 px-4">No.</th>
                <th className="py-3 px-4">Nomor Tiket</th>
                <th className="py-3 px-4">Uraian Masalah</th>
                <th className="py-3 px-4">Lokasi Kejadian</th>
                <th className="py-3 px-4">Pelapor</th>
                <th className="py-3 px-4">Status Akhir</th>
                <th className="py-3 px-4">Tanggal Masuk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-medium text-gray-700 dark:text-gray-300">
              {filteredData.map((item, idx) => (
                <tr key={item.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40">
                  <td className="py-3 px-4 text-gray-400 font-mono">{idx + 1}</td>
                  <td className="py-3 px-4 font-mono font-bold text-gray-900 dark:text-white">{item.ticket_code}</td>
                  <td className="py-3 px-4 font-bold text-gray-800 dark:text-gray-200 max-w-xs truncate">{item.title}</td>
                  <td className="py-3 px-4 truncate max-w-xs">{item.location_name || '-'}</td>
                  <td className="py-3 px-4">{item.author_display || 'Warga'}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      ['resolved', 'closed'].includes(item.status)
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : item.status === 'in_progress'
                          ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                    }`}>
                      {item.status_label || item.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-500 text-[11px] whitespace-nowrap">{formatDateTime(item.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
