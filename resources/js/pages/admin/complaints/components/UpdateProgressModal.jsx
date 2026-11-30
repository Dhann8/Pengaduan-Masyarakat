import React, { useState, useEffect } from 'react';
import { X, Wrench, CheckCircle2, UploadCloud } from 'lucide-react';
import ModalPortal from '../../../../components/ui/ModalPortal';
import ConfirmActionModal from '../../../../components/ui/ConfirmActionModal';

export default function AdminUpdateProgressModal({ complaint, isOpen, onClose, onUpdateProgress }) {
  const [newStatus, setNewStatus] = useState(complaint?.status === 'resolved' ? 'resolved' : 'in_progress');
  const [notes, setNotes] = useState('');
  const [proofImage, setProofImage] = useState(complaint?.after_image || null);
  const [validationError, setValidationError] = useState('');
  const [pendingPayload, setPendingPayload] = useState(null);

  useEffect(() => {
    if (isOpen && complaint) {
      setNewStatus(complaint?.status === 'resolved' ? 'resolved' : 'in_progress');
      setNotes('');
      setProofImage(complaint?.after_image || null);
      setValidationError('');
      setPendingPayload(null);
    }
  }, [isOpen, complaint?.id]);

  if (!isOpen || !complaint) return null;

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!notes.trim()) {
      setValidationError('Mohon masukkan catatan progres atau laporan pengerjaan.');
      return;
    }

    setPendingPayload({
      status: newStatus,
      status_label: newStatus === 'resolved' ? 'Tuntas Ditangani' : 'Sedang Ditangani Petugas',
      notes: notes.trim(),
      proof_image: proofImage
    });
  };

  const handleConfirmProgress = () => {
    if (!pendingPayload) return;
    onUpdateProgress(complaint.id, pendingPayload);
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
        <div className="relative bg-white dark:bg-gray-900 w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 dark:border-gray-800 overflow-hidden my-8 modal-panel-enter">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-gray-800 flex items-center justify-between bg-slate-50 dark:bg-gray-800/80">
          <div>
            <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">{complaint.ticket_code}</span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
              Update Progres Penanganan Lapangan
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700 text-slate-500 dark:text-gray-400 hover:text-slate-800 dark:hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {/* Status Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 mb-1">
              Perbarui Status Pengaduan
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setNewStatus('in_progress')}
                className={`p-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold cursor-pointer transition-all ${
                  newStatus === 'in_progress'
                    ? 'border-amber-500 dark:border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 ring-2 ring-amber-500/20'
                    : 'border-slate-200 dark:border-gray-700 bg-slate-50 dark:bg-gray-800 text-slate-600 dark:text-gray-300'
                }`}
              >
                <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Sedang Ditangani (Proses)</span>
              </button>

              <button
                type="button"
                onClick={() => setNewStatus('resolved')}
                className={`p-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold cursor-pointer transition-all ${
                  newStatus === 'resolved'
                    ? 'border-emerald-500 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 dark:border-gray-700 bg-slate-50 dark:bg-gray-800 text-slate-600 dark:text-gray-300'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Tuntas Ditangani (Selesai)</span>
              </button>
            </div>
          </div>

          {/* Catatan / Laporan Pengerjaan */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 mb-1">
              Catatan Progres / Hasil Tindak Lanjut Petugas <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                if (validationError) setValidationError('');
              }}
              placeholder="Jelaskan tindakan yang telah dilakukan di lapangan..."
              className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-gray-800 border rounded-xl text-xs text-slate-800 dark:text-gray-200 placeholder-slate-400 dark:placeholder-gray-500 focus:bg-white dark:focus:bg-gray-800 focus:outline-none focus:ring-2 resize-none ${
                validationError
                  ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500/30'
                  : 'border-slate-200 dark:border-gray-700 focus:ring-teal-500/30'
              }`}
            />
            {validationError && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold mt-1">
                {validationError}
              </p>
            )}
          </div>

          {/* Upload Foto Bukti Selesai (After Image) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 mb-1">
              Foto Bukti Penanganan Selesai (Before vs After)
            </label>
            {proofImage ? (
              <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-100 dark:bg-gray-800 border border-slate-200 dark:border-gray-700">
                <img src={proofImage} alt="Bukti Penanganan" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setProofImage(null)}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white hover:bg-black"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-200 dark:border-gray-700 rounded-2xl hover:border-teal-400 dark:hover:border-teal-500 bg-slate-50/50 dark:bg-gray-800/50 cursor-pointer transition-colors">
                <UploadCloud className="w-7 h-7 text-slate-400 dark:text-gray-500 mb-1" />
                <span className="text-xs font-bold text-teal-700 dark:text-teal-400">Unggah Foto Hasil Perbaikan</span>
                <span className="text-[11px] text-slate-400 dark:text-gray-500 mt-0.5">Format JPG, PNG hingga 5MB</span>
                <input type="file" accept="image/*" onChange={handleImageChange} className="sr-only" />
              </label>
            )}
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-gray-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 cursor-pointer"
            >
              Simpan Update Progres
            </button>
          </div>

        </form>

        </div>
      </div>

      {/* Popup Konfirmasi Update Progres */}
      <ConfirmActionModal
        isOpen={Boolean(pendingPayload)}
        onClose={() => setPendingPayload(null)}
        onConfirm={handleConfirmProgress}
        variant={pendingPayload?.status === 'resolved' ? 'success' : 'warning'}
        icon={pendingPayload?.status === 'resolved' ? CheckCircle2 : Wrench}
        badgeLabel="Konfirmasi Progres"
        title={
          pendingPayload?.status === 'resolved'
            ? 'Tandai Pengaduan Tuntas Selesai?'
            : 'Simpan Update Progres Penanganan?'
        }
        description="Perubahan status dan catatan tindak lanjut akan tercatat pada linimasa penanganan dan dapat dipantau oleh pelapor."
        details={[
          { label: 'Kode Tiket', value: complaint.ticket_code, mono: true },
          { label: 'Status Baru', value: pendingPayload?.status_label || '-' },
          { label: 'Foto Bukti', value: pendingPayload?.proof_image ? 'Terlampir' : 'Belum diunggah' }
        ]}
        confirmLabel={
          pendingPayload?.status === 'resolved'
            ? 'Ya, Tandai Tuntas'
            : 'Ya, Simpan Progres'
        }
      />
    </ModalPortal>
  );
}
