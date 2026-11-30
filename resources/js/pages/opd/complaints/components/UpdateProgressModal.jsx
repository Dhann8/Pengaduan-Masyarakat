import React, { useState } from 'react';
import { X, Wrench, CheckCircle2, UploadCloud, Loader2, AlertCircle } from 'lucide-react';
import ModalPortal from '../../../../components/ui/ModalPortal';

export default function OpdUpdateProgressModal({ complaint, initialStatus = 'in_progress', onClose, onSubmit }) {
  const [newStatus, setNewStatus] = useState(initialStatus);
  const [message, setMessage] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  if (!complaint) return null;

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setProofFile(file);
    setProofPreview(URL.createObjectURL(file));
  };

  const clearFile = () => {
    setProofFile(null);
    setProofPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!message.trim()) {
      setError('Catatan tindak lanjut wajib diisi.');
      return;
    }
    if (newStatus === 'resolved' && !proofFile) {
      setError('Foto bukti pengerjaan wajib dilampirkan untuk menyelesaikan tugas.');
      return;
    }

    const formData = new FormData();
    formData.append('message', message.trim());
    formData.append('status_after', newStatus);
    if (proofFile) formData.append('proof_image', proofFile);

    setIsSaving(true);
    try {
      await onSubmit(complaint.ticket_code, formData);
      onClose();
    } catch (err) {
      const firstError = err?.data?.errors ? Object.values(err.data.errors)[0]?.[0] : null;
      setError(firstError || err.message || 'Gagal menyimpan progres.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalPortal isOpen={Boolean(complaint)}>
      <div className="fixed inset-0 z-[9999] overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
        <div className="relative bg-white dark:bg-gray-900 w-full max-w-xl rounded-3xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50/70 dark:bg-gray-800/80">
            <div className="min-w-0">
              <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">{complaint.ticket_code}</span>
              <h3 className="text-base font-bold text-gray-900 dark:text-white mt-0.5 truncate">
                Update Progres Penanganan Lapangan
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700">
              <div className="text-xs font-bold text-gray-900 dark:text-white">{complaint.title}</div>
              <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{complaint.location_name}</div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Perbarui Status Penanganan</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setNewStatus('in_progress')}
                  className={`p-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold cursor-pointer transition-all ${
                    newStatus === 'in_progress'
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 ring-2 ring-amber-500/20'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Sedang Dikerjakan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewStatus('resolved')}
                  className={`p-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold cursor-pointer transition-all ${
                    newStatus === 'resolved'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Tuntas (Selesai)</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                Catatan Tindak Lanjut Petugas <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Jelaskan tindakan yang telah dilakukan di lapangan..."
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-xs text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:bg-white dark:focus:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                Foto Bukti Lapangan {newStatus === 'resolved' && <span className="text-rose-500">*</span>}
              </label>
              {proofPreview ? (
                <div className="relative aspect-video rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                  <img src={proofPreview} alt="Bukti Penanganan" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={clearFile}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl hover:border-blue-500 dark:hover:border-blue-400 bg-gray-50/50 dark:bg-gray-800/50 cursor-pointer transition-colors">
                  <UploadCloud className="w-7 h-7 text-gray-400 dark:text-gray-500 mb-1" />
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400">Unggah Foto Bukti</span>
                  <span className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">JPG, PNG, WEBP hingga 5MB</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="sr-only" />
                </label>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 shadow-xs cursor-pointer flex items-center gap-2 transition-colors"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Simpan Update Progres
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
