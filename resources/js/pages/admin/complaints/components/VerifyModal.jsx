import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, XCircle, AlertTriangle, Building2, MapPin, Calendar, FileText } from 'lucide-react';
import ModalPortal from '../../../../components/ui/ModalPortal';
import ConfirmActionModal from '../../../../components/ui/ConfirmActionModal';
import api from '../../../../services/api';

export default function AdminVerifyModal({ complaint, isOpen, onClose, onVerify, departments = [] }) {
  const [decision, setDecision] = useState('approve'); // 'approve' | 'reject'
  const [selectedDeptId, setSelectedDeptId] = useState(complaint?.department?.name || 'Badan Penanggulangan Bencana Daerah (BPBD)');
  const [isEmergency, setIsEmergency] = useState(complaint?.is_emergency || false);
  const [adminNotes, setAdminNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [validationError, setValidationError] = useState('');
  const [pendingPayload, setPendingPayload] = useState(null);
  const [deptList, setDeptList] = useState(departments);
  const [masterRejectionReasons, setMasterRejectionReasons] = useState([]);

  useEffect(() => {
    api.getAdminRejectionReasons()
      .then((data) => {
        if (Array.isArray(data)) {
          setMasterRejectionReasons(data.filter((r) => r.is_active !== false));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (departments && departments.length > 0) {
      setDeptList(departments);
    } else {
      api.getAdminDepartments()
        .then((data) => {
          if (Array.isArray(data) && data.length > 0) {
            setDeptList(data);
          }
        })
        .catch(() => {});
    }
  }, [departments]);

  useEffect(() => {
    if (isOpen && complaint) {
      setDecision('approve');
      setSelectedDeptId(complaint?.department?.name || deptList[0]?.name || 'Badan Penanggulangan Bencana Daerah (BPBD)');
      setIsEmergency(Boolean(complaint?.is_emergency));
      setAdminNotes('');
      setRejectionReason('');
      setValidationError('');
      setPendingPayload(null);
    }
  }, [isOpen, complaint?.id]);

  if (!isOpen || !complaint) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');
    if (decision === 'approve') {
      const selectedDept = deptList.find((d) => String(d.id) === String(selectedDeptId) || d.name === selectedDeptId) || deptList[0];
      setPendingPayload({
        action: 'approve',
        status: 'verified',
        status_label: 'Diverifikasi & Didisposisikan',
        is_emergency: isEmergency,
        department_id: selectedDept?.id,
        department_name: selectedDept?.name,
        notes: adminNotes || 'Laporan telah divalidasi kebenarannya dan diteruskan ke satuan kerja terkait.',
        admin_notes: adminNotes || 'Laporan telah divalidasi kebenarannya dan diteruskan ke satuan kerja terkait.'
      });
    } else {
      if (!rejectionReason.trim()) {
        setValidationError('Mohon isi alasan penolakan laporan terlebih dahulu.');
        return;
      }
      setPendingPayload({
        action: 'reject',
        status: 'rejected',
        status_label: 'Laporan Ditolak',
        rejection_reason: rejectionReason.trim(),
        notes: rejectionReason.trim(),
        admin_notes: rejectionReason.trim(),
        is_emergency: false
      });
    }
  };

  const handleConfirmVerify = () => {
    if (!pendingPayload) return;
    onVerify(complaint.id, pendingPayload);
    setPendingPayload(null);
    onClose();
  };

  return (
    <ModalPortal isOpen={isOpen && Boolean(complaint)}>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && !pendingPayload) onClose();
        }}
        className="fixed inset-0 z-[9999] overflow-y-auto bg-slate-950/65 dark:bg-black/80 backdrop-blur-md flex items-center justify-center p-4 modal-backdrop-enter"
      >
        <div className="relative bg-white dark:bg-gray-900 w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 dark:border-gray-800 overflow-hidden my-8 modal-panel-enter">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-gray-800 flex items-center justify-between bg-slate-50 dark:bg-gray-800/80">
          <div>
            <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">{complaint.ticket_code}</span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
              Verifikasi & Disposisi Pengaduan Masuk
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-slate-500 dark:text-gray-400 hover:text-slate-800 dark:hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Complaint Preview Summary */}
        <div className="p-6 border-b border-slate-100 dark:border-gray-800 bg-slate-50/50 dark:bg-gray-800/40 space-y-2">
          <h4 className="font-bold text-slate-900 dark:text-white text-sm">{complaint.title}</h4>
          <p className="text-xs text-slate-600 dark:text-gray-300 line-clamp-2">{complaint.description}</p>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-gray-400 pt-1">
            <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-rose-500" /> {complaint.location_name}</span>
            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {complaint.incident_date}</span>
          </div>
        </div>

        {/* Verification Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          
          {/* Decision Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 mb-2">
              Keputusan Validasi Laporan
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDecision('approve')}
                className={`p-3.5 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                  decision === 'approve'
                    ? 'border-emerald-500 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-300 shadow-xs ring-2 ring-emerald-500/20'
                    : 'border-slate-200 dark:border-gray-700 bg-slate-50 dark:bg-gray-800 text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-750'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Valid (Terima & Disposisi)</span>
              </button>

              <button
                type="button"
                onClick={() => setDecision('reject')}
                className={`p-3.5 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                  decision === 'reject'
                    ? 'border-rose-500 dark:border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-300 shadow-xs ring-2 ring-rose-500/20'
                    : 'border-slate-200 dark:border-gray-700 bg-slate-50 dark:bg-gray-800 text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-750'
                }`}
              >
                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span>Tidak Valid / Tolak Laporan</span>
              </button>
            </div>
          </div>

          {decision === 'approve' ? (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Disposition Department */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 mb-1">
                  Disposisikan ke Instansi / Dinas Penanggung Jawab
                </label>
                <select
                  value={selectedDeptId}
                  onChange={(e) => setSelectedDeptId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 focus:bg-white dark:focus:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                >
                  {deptList.map((dept) => (
                    <option key={dept.id || dept.code} value={dept.name}>
                      {dept.code} - {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Emergency Toggle */}
              <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white block">Tandai Sebagai Kasus Bencana / Siaga Darurat</span>
                    <span className="text-[11px] text-slate-600 dark:text-gray-400">Akan memicu banner peringatan darurat di landing page publik</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isEmergency}
                  onChange={(e) => setIsEmergency(e.target.checked)}
                  className="w-5 h-5 text-teal-600 rounded-md focus:ring-teal-500 cursor-pointer"
                />
              </div>

              {/* Instructions / Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 mb-1">
                  Catatan / Instruksi Disposisi ke Dinas (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Contoh: Mohon koordinasi dengan aparat desa setempat dan bawa pompa sedot portable..."
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs text-slate-800 dark:text-gray-200 placeholder-slate-400 dark:placeholder-gray-500 focus:bg-white dark:focus:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-teal-500/30 resize-none"
                />
              </div>
            </div>
          ) : (
            <div className="animate-in fade-in duration-150 space-y-3">
              {masterRejectionReasons.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 mb-1">
                    Pilih Cepat Alasan Penolakan Baku (Master Data)
                  </label>
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        setRejectionReason(e.target.value);
                        if (validationError) setValidationError('');
                      }
                    }}
                    className="w-full h-10 px-3.5 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-gray-200 cursor-pointer"
                  >
                    <option value="">-- Pilih Alasan Baku dari Master Data --</option>
                    {masterRejectionReasons.map((r) => (
                      <option key={r.id} value={r.title}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 mb-1">
                  Alasan Penolakan Laporan <span className="text-rose-500">*</span>
                </label>
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  if (validationError) setValidationError('');
                }}
                placeholder="Jelaskan alasan penolakan secara jelas (misal: Bukti foto buram/tidak sesuai, lokasi di luar yurisdiksi, atau laporan duplikat)..."
                className={`w-full px-4 py-2 bg-slate-50 dark:bg-gray-800 border rounded-xl text-xs text-slate-800 dark:text-gray-200 placeholder-slate-400 dark:placeholder-gray-500 focus:bg-white dark:focus:bg-gray-800 focus:outline-none focus:ring-2 resize-none ${
                  validationError
                    ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500/30'
                    : 'border-slate-200 dark:border-gray-700 focus:ring-rose-500/30'
                }`}
              />
              {validationError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold mt-1">
                  {validationError}
                </p>
              )}
              </div>
            </div>
          )}

          {/* Modal Actions */}
          <div className="pt-4 border-t border-slate-100 dark:border-gray-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-xl text-xs font-bold text-white shadow-md transition-all cursor-pointer ${
                decision === 'approve'
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                  : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
              }`}
            >
              {decision === 'approve' ? 'Simpan & Disposisikan' : 'Tolak Pengaduan'}
            </button>
          </div>

        </form>

        </div>
      </div>

      {/* Popup Konfirmasi Keputusan Verifikasi */}
      <ConfirmActionModal
        isOpen={Boolean(pendingPayload)}
        onClose={() => setPendingPayload(null)}
        onConfirm={handleConfirmVerify}
        variant={pendingPayload?.action === 'reject' ? 'danger' : 'success'}
        icon={pendingPayload?.action === 'reject' ? XCircle : CheckCircle2}
        badgeLabel={pendingPayload?.action === 'reject' ? 'Konfirmasi Penolakan' : 'Konfirmasi Disposisi'}
        title={
          pendingPayload?.action === 'reject'
            ? 'Tolak Pengaduan Ini?'
            : 'Simpan Verifikasi & Disposisikan?'
        }
        description={
          pendingPayload?.action === 'reject'
            ? 'Laporan akan ditandai sebagai ditolak dan alasan penolakan akan disampaikan kepada pelapor.'
            : 'Laporan akan divalidasi dan langsung didisposisikan ke satuan kerja / OPD penanggung jawab.'
        }
        details={
          pendingPayload?.action === 'reject'
            ? [
                { label: 'Kode Tiket', value: complaint.ticket_code, mono: true },
                { label: 'Alasan', value: pendingPayload.rejection_reason }
              ]
            : [
                { label: 'Kode Tiket', value: complaint.ticket_code, mono: true },
                { label: 'OPD Tujuan', value: pendingPayload?.department_name || '-' },
                { label: 'Status Darurat', value: pendingPayload?.is_emergency ? 'Ya (Siaga Darurat)' : 'Reguler' }
              ]
        }
        warningText={
          pendingPayload?.is_emergency
            ? 'Mode Siaga Darurat aktif: laporan ini akan memicu banner peringatan darurat pada halaman publik.'
            : null
        }
        confirmLabel={pendingPayload?.action === 'reject' ? 'Ya, Tolak Pengaduan' : 'Ya, Simpan & Disposisikan'}
      />
    </ModalPortal>
  );
}
