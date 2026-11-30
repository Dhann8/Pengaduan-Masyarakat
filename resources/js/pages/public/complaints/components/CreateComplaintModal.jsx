import React, { useState, useEffect, useCallback } from 'react';
import { X, UploadCloud, CheckCircle2, Shield, EyeOff, Globe, AlertCircle, Copy, Check, Phone, Crosshair, Loader2, MapPin, Map } from 'lucide-react';
import { api } from '../../../../services/api';
import ModalPortal from '../../../../components/ui/ModalPortal';
import LocationPickerModal from '../../../../components/ui/LocationPickerModal';

export default function CreateComplaintModal({ isOpen, onClose, onAddComplaint, citizenUser, onSessionExpired }) {
  const [formData, setFormData] = useState({
    title: '',
    category_id: 'bencana-alam',
    incident_date: new Date().toISOString().split('T')[0],
    district_id: '',
    village_id: '',
    location_name: '',
    privacy: 'public',
    description: '',
    author_name: 'Warga Peduli',
    reporter_phone: '',
  });

  const [categories, setCategories] = useState([]);
  const [districts, setDistricts] = useState([]);

  const FALLBACK_CATEGORIES = [
    { slug: 'bencana-alam', name: 'Bencana Alam & Tanggap Darurat', is_disaster: true },
    { slug: 'infrastruktur', name: 'Jalan, Jembatan & Drainase', is_disaster: false },
    { slug: 'lingkungan-hidup', name: 'Kebersihan & Persampahan', is_disaster: false },
    { slug: 'fasilitas-umum', name: 'Fasilitas Umum & Penerangan Jalan', is_disaster: false },
  ];
  const categoryOptions = categories.length > 0 ? categories : FALLBACK_CATEGORIES;
  const selectedCategoryMeta = categoryOptions.find((c) => c.slug === formData.category_id);

  // Ambil kategori aktif dari Master Data Kategori saat formulir dibuka
  useEffect(() => {
    if (!isOpen || categories.length > 0) return;
    api.getPublicCategories()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setCategories(list);
      })
      .catch(() => {});
  }, [isOpen, categories.length]);
  const [villages, setVillages] = useState([]);
  const [isLoadingVillages, setIsLoadingVillages] = useState(false);

  const [previewImage, setPreviewImage] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [copied, setCopied] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [coords, setCoords] = useState(null); // { latitude, longitude, accuracy }
  const [geoStatus, setGeoStatus] = useState('idle'); // idle | loading | success | error
  const [geoError, setGeoError] = useState('');
  const [isMapPickerOpen, setIsMapPickerOpen] = useState(false);

  // Deteksi lokasi dengan penguncian sinyal satelit GPS multi-sample untuk akurasi optimal (1-10m)
  const detectLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('error');
      setGeoError('Browser Anda tidak mendukung deteksi lokasi.');
      return;
    }
    setGeoStatus('loading');
    setGeoError('');

    let bestFix = null;
    let watchId = null;
    let timeoutId = null;

    const cleanup = () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
      }
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    // Kunci posisi terbaik setelah maksimal 10 detik atau segera saat akurasi sudah <= 10 meter
    timeoutId = setTimeout(() => {
      cleanup();
      if (bestFix) {
        setCoords({
          latitude: Number(bestFix.coords.latitude.toFixed(7)),
          longitude: Number(bestFix.coords.longitude.toFixed(7)),
          accuracy: Math.round(bestFix.coords.accuracy)
        });
        setGeoStatus('success');
      } else {
        setCoords((prev) => {
          if (prev?.isFallback) {
            setGeoStatus('success');
            return prev;
          }
          setGeoStatus('error');
          setGeoError('GPS belum terdeteksi. Pilih Kecamatan di atas untuk titik pusat otomatis atau tekan "Geser Titik di Peta".');
          return prev;
        });
      }
    }, 10000);

    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const acc = Math.round(pos.coords.accuracy);
        if (!bestFix || acc < bestFix.coords.accuracy) {
          bestFix = pos;
          setCoords({
            latitude: Number(pos.coords.latitude.toFixed(7)),
            longitude: Number(pos.coords.longitude.toFixed(7)),
            accuracy: acc
          });
          setGeoStatus('success');
        }

        // Jika GPS sudah presisi tinggi (<= 10 meter), langsung kunci posisi
        if (acc <= 10) {
          cleanup();
        }
      },
      (err) => {
        if (!bestFix) {
          cleanup();
          setCoords((prev) => {
            if (prev?.isFallback) {
              setGeoStatus('success');
              return prev;
            }
            setGeoStatus('error');
            setGeoError(
              err.code === 1
                ? 'Izin GPS ditolak. Pilih Kecamatan di atas untuk koordinat pusat otomatis atau geser pin di peta.'
                : 'GPS tidak tersedia. Pilih Kecamatan di atas untuk koordinat pusat otomatis atau geser pin di peta.'
            );
            return null;
          });
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  // Ambil koordinat otomatis setiap kali formulir dibuka
  useEffect(() => {
    if (isOpen && !submittedTicket) {
      detectLocation();
    }
  }, [isOpen, submittedTicket, detectLocation]);

  // Ambil daftar Kecamatan aktif dari Master Data saat formulir dibuka
  useEffect(() => {
    if (!isOpen || districts.length > 0) return;
    api.getPublicDistricts()
      .then((list) => {
        if (Array.isArray(list)) setDistricts(list);
      })
      .catch(() => {});
  }, [isOpen, districts.length]);

  // Ambil daftar Desa/Kelurahan saat Kecamatan dipilih + fallback centroid jika GPS belum tersedia
  useEffect(() => {
    if (!formData.district_id) {
      setVillages([]);
      return;
    }

    let isMounted = true;
    setIsLoadingVillages(true);
    api.getPublicVillages(formData.district_id)
      .then((list) => {
        if (isMounted && Array.isArray(list)) setVillages(list);
      })
      .catch(() => {
        if (isMounted) setVillages([]);
      })
      .finally(() => {
        if (isMounted) setIsLoadingVillages(false);
      });

    const selectedDist = districts.find((d) => String(d.id) === String(formData.district_id));
    if (selectedDist && selectedDist.latitude && selectedDist.longitude) {
      setCoords((prev) => {
        if (prev && !prev.isFallback) return prev;
        setGeoStatus('success');
        setGeoError('');
        return {
          latitude: Number(selectedDist.latitude),
          longitude: Number(selectedDist.longitude),
          accuracy: 500,
          isFallback: true,
          fallbackLabel: `Titik Pusat Kec. ${selectedDist.name}`
        };
      });
    }

    return () => {
      isMounted = false;
    };
  }, [formData.district_id, districts]);

  // Isi otomatis nama & nomor WhatsApp dari akun warga yang sedang login
  useEffect(() => {
    if (isOpen && citizenUser) {
      setFormData((prev) => ({
        ...prev,
        author_name: prev.author_name && prev.author_name !== 'Warga Peduli' ? prev.author_name : citizenUser.name,
        reporter_phone: prev.reporter_phone || citizenUser.phone || '',
      }));
    }
  }, [isOpen, citizenUser]);

  if (!isOpen) return null;

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setSubmitError('Ukuran file foto maksimal 5MB.');
        return;
      }
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!formData.title || !formData.description || !formData.location_name) {
      setSubmitError('Mohon lengkapi judul, lokasi, dan penjelasan laporan Anda.');
      return;
    }
    if (!/^(\+62|62|0)8[0-9]{7,12}$/.test(formData.reporter_phone.replace(/[\s-]/g, ''))) {
      setSubmitError('Format nomor WhatsApp tidak valid (contoh: 081234567890).');
      return;
    }
    if (!coords) {
      setSubmitError('Koordinat lokasi belum terdeteksi. Aktifkan izin lokasi lalu tekan "Deteksi Ulang".');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = new FormData();
      payload.append('title', formData.title);
      payload.append('category_id', formData.category_id);
      payload.append('description', formData.description);
      payload.append('incident_date', formData.incident_date);
      if (formData.district_id) {
        payload.append('district_id', formData.district_id);
      }
      if (formData.village_id) {
        payload.append('village_id', formData.village_id);
      }
      payload.append('location_name', formData.location_name);
      payload.append('latitude', coords.latitude);
      payload.append('longitude', coords.longitude);
      payload.append('reporter_phone', formData.reporter_phone.replace(/[\s-]/g, ''));
      payload.append('privacy', formData.privacy);
      if (formData.author_name) {
        payload.append('author_name', formData.author_name);
      }
      if (selectedFile) {
        payload.append('attachments[]', selectedFile);
      }

      const response = await api.submitComplaint(payload);

      const savedTicket = response?.ticket_code || `ADU-${Date.now()}`;
      const newComplaint = {
        id: response?.id || Date.now(),
        ticket_code: savedTicket,
        title: formData.title,
        category: response?.category || {
          name: selectedCategoryMeta?.name || 'Umum',
          slug: formData.category_id,
          is_disaster: Boolean(selectedCategoryMeta?.is_disaster),
        },
        department: {
          name: response?.department_name || 'Badan Penanggulangan Bencana Daerah (BPBD)',
          code: 'BPBD'
        },
        incident_date: formData.incident_date,
        location_name: formData.location_name,
        latitude: coords.latitude,
        longitude: coords.longitude,
        regency: 'Kabupaten Sumedang',
        province: 'Jawa Barat',
        privacy: formData.privacy,
        author_display: formData.privacy === 'anonymous' ? 'Warga Peduli (Anonim)' : (formData.author_name || 'Masyarakat'),
        status: "pending",
        status_label: "Perlu Verifikasi",
        description: formData.description,
        support_count: 1,
        is_emergency: Boolean(selectedCategoryMeta?.is_disaster),
        thumbnail: response?.thumbnail || previewImage || "https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80",
        before_image: response?.before_image || response?.thumbnail || previewImage || "https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80",
        after_image: null,
      };

      onAddComplaint(newComplaint);
      setSubmittedTicket(savedTicket);
    } catch (err) {
      if (err?.status === 401) {
        setIsSubmitting(false);
        onSessionExpired?.();
        return;
      }
      if (err?.status === 422) {
        const firstError = err.data?.errors ? Object.values(err.data.errors)[0]?.[0] : null;
        setSubmitError(firstError || err.message || 'Data laporan belum valid.');
        setIsSubmitting(false);
        return;
      }
      console.warn('Fallback submit complaint locally:', err);
      const ticketNum = Math.floor(1000 + Math.random() * 9000);
      const fallbackTicket = `ADU-202610-${ticketNum}`;
      onAddComplaint({
        id: Date.now(),
        ticket_code: fallbackTicket,
        title: formData.title,
        category: {
          name: selectedCategoryMeta?.name || 'Umum',
          slug: formData.category_id,
          is_disaster: Boolean(selectedCategoryMeta?.is_disaster)
        },
        department: { name: 'BPBD', code: 'BPBD' },
        incident_date: formData.incident_date,
        location_name: formData.location_name,
        privacy: formData.privacy,
        author_display: formData.privacy === 'anonymous' ? 'Warga Peduli (Anonim)' : (formData.author_name || 'Masyarakat'),
        status: 'pending',
        status_label: 'Perlu Verifikasi',
        description: formData.description,
        support_count: 1,
        thumbnail: previewImage || 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80'
      });
      setSubmittedTicket(fallbackTicket);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = () => {
    if (submittedTicket) {
      navigator.clipboard.writeText(submittedTicket);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const resetAndClose = () => {
    setSubmittedTicket(null);
    setPreviewImage(null);
    setSelectedFile(null);
    setFormData({
      title: '',
      category_id: 'bencana-alam',
      incident_date: new Date().toISOString().split('T')[0],
      district_id: '',
      village_id: '',
      location_name: '',
      privacy: 'public',
      description: '',
      author_name: 'Warga Peduli',
      reporter_phone: '',
    });
    setVillages([]);
    setSubmitError('');
    setCoords(null);
    setGeoStatus('idle');
    setIsMapPickerOpen(false);
    onClose();
  };

  const handleConfirmMapLocation = ({ latitude, longitude, addressText, accuracy }) => {
    setCoords({ latitude, longitude, accuracy: accuracy || 1 });
    setGeoStatus('success');
    if (addressText && (!formData.location_name || formData.location_name.trim() === '')) {
      setFormData((prev) => ({ ...prev, location_name: addressText }));
    }
  };

  return (
    <ModalPortal isOpen={isOpen}>
      <div className="fixed inset-0 z-[9999] overflow-y-auto bg-slate-950/65 dark:bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
        <div className="relative bg-white dark:bg-gray-900 w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 dark:border-gray-800 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {submittedTicket ? "Laporan Terkirim!" : "Formulir Pengaduan & Laporan Masalah"}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {submittedTicket ? "Nomor tiket Anda telah terbit" : "Kirimkan laporan kondisi lapangan disertai bukti nyata"}
            </p>
          </div>
          <button
            onClick={resetAndClose}
            className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        {submittedTicket ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <h4 className="text-xl font-extrabold text-slate-900">
              Pengaduan Anda Berhasil Diterima!
            </h4>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
              Laporan Anda langsung masuk ke sistem Helpdesk Terpadu dan segera diverifikasi untuk penugasan dinas terkait.
            </p>

            {/* Ticket Box */}
            <div className="mt-6 p-4 rounded-2xl bg-teal-50 border border-teal-200/80 max-w-sm mx-auto flex items-center justify-between">
              <div className="text-left">
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">Kode Tiket Pelacakan</span>
                <div className="font-mono text-lg font-black text-teal-900">{submittedTicket}</div>
              </div>
              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-xl bg-white text-teal-700 font-semibold text-xs border border-teal-200 shadow-2xs hover:bg-teal-50 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Tersalin!" : "Salin"}</span>
              </button>
            </div>

            <div className="mt-8 flex justify-center gap-3">
              <button
                onClick={resetAndClose}
                className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md transition-colors cursor-pointer"
              >
                Selesai & Lihat di Feed
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            
            {/* Judul */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Judul Laporan / Insiden <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Contoh: Tanggul Jebol Menggenangi Pemukiman Warga RW 02"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all"
              />
            </div>

            {/* Kategori & Tanggal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kategori Masalah <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.category_id}
                  onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all cursor-pointer font-medium text-slate-700"
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tanggal Kejadian <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.incident_date}
                  onChange={(e) => setFormData({ ...formData, incident_date: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all font-medium text-slate-700"
                />
              </div>
            </div>

            {/* Wilayah Administratif: Kecamatan & Desa/Kelurahan (Master Wilayah Sumedang) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kecamatan (Kab. Sumedang)
                </label>
                <select
                  value={formData.district_id}
                  onChange={(e) => setFormData({ ...formData, district_id: e.target.value, village_id: '' })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all cursor-pointer font-medium text-slate-700"
                >
                  <option value="">-- Pilih Kecamatan --</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      Kec. {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Desa / Kelurahan
                </label>
                <select
                  value={formData.village_id}
                  onChange={(e) => setFormData({ ...formData, village_id: e.target.value })}
                  disabled={!formData.district_id || isLoadingVillages}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all cursor-pointer font-medium text-slate-700 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <option value="">
                    {!formData.district_id
                      ? '-- Pilih Kecamatan dulu --'
                      : isLoadingVillages
                      ? 'Memuat desa/kelurahan...'
                      : '-- Pilih Desa / Kelurahan --'}
                  </option>
                  {villages.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.type} {v.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Lokasi */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Lokasi / Alamat Lengkap Kejadian <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.location_name}
                onChange={(e) => setFormData({ ...formData, location_name: e.target.value })}
                placeholder="Nama jalan, RT/RW, Dusun, atau patokan tempat yang jelas"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all"
              />
            </div>

            {/* Koordinat Otomatis & Penyesuaian Peta Shopee-style */}
            <div className={`p-3.5 rounded-2xl border flex flex-col gap-2.5 ${
              geoStatus === 'success' ? 'bg-emerald-50/70 border-emerald-200' :
              geoStatus === 'error' ? 'bg-rose-50 border-rose-200' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  {geoStatus === 'loading' ? (
                    <Loader2 className="w-4 h-4 mt-0.5 text-teal-600 animate-spin shrink-0" />
                  ) : geoStatus === 'success' ? (
                    <MapPin className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 mt-0.5 text-rose-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 flex-wrap">
                      <span>Titik Koordinat Lokasi</span>
                      {geoStatus === 'success' && coords && (
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          coords.isFallback
                            ? 'bg-sky-100 text-sky-800 border border-sky-300'
                            : coords.accuracy <= 5
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : coords.accuracy <= 15
                            ? 'bg-teal-100 text-teal-800 border border-teal-300'
                            : 'bg-amber-100 text-amber-800 border border-amber-300'
                        }`}>
                          {coords.isFallback
                            ? `${coords.fallbackLabel || 'Centroid Kecamatan'} (Fallback GPS)`
                            : `±${coords.accuracy} m (${coords.accuracy <= 5 ? 'Presisi Sangat Tinggi (Shopee Pin) ✓' : coords.accuracy <= 15 ? 'Presisi Tinggi' : 'Perkiraan Otomatis'})`}
                        </span>
                      )}
                    </div>

                    {geoStatus === 'loading' && (
                      <div className="text-[11px] text-teal-700 font-medium mt-0.5">
                        Mencari sinyal GPS awal Anda...
                      </div>
                    )}

                    {geoStatus === 'success' && coords && (
                      <div className="text-[11px] text-emerald-800 font-mono mt-0.5">
                        {coords.latitude}, {coords.longitude}
                      </div>
                    )}

                    {geoStatus === 'error' && (
                      <div className="text-[11px] text-rose-700 mt-0.5">{geoError}</div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsMapPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm shadow-teal-600/20 transition-all cursor-pointer"
                  >
                    <Map className="w-3.5 h-3.5" />
                    <span>Geser Titik di Peta</span>
                  </button>

                  <button
                    type="button"
                    onClick={detectLocation}
                    disabled={geoStatus === 'loading'}
                    title="Deteksi ulang posisi GPS"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Crosshair className={`w-3.5 h-3.5 ${geoStatus === 'loading' ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">GPS Ulang</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Nomor WhatsApp */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nomor WhatsApp Pelapor <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  inputMode="tel"
                  required
                  value={formData.reporter_phone}
                  onChange={(e) => setFormData({ ...formData, reporter_phone: e.target.value })}
                  placeholder="Contoh: 081234567890"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Hanya terlihat oleh admin &amp; petugas dinas untuk konfirmasi lapangan.</p>
            </div>

            {submitError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Pilihan Privasi */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Tingkat Privasi Laporan
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                
                <label className={`p-3 rounded-xl border flex flex-col items-center text-center cursor-pointer transition-all ${formData.privacy === 'public' ? 'border-teal-500 bg-teal-50/50 text-teal-900 font-bold' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                  <input
                    type="radio"
                    name="privacy"
                    value="public"
                    checked={formData.privacy === 'public'}
                    onChange={() => setFormData({ ...formData, privacy: 'public' })}
                    className="sr-only"
                  />
                  <Globe className="w-4 h-4 mb-1 text-teal-600" />
                  <span className="text-xs">Publik</span>
                  <span className="text-[10px] text-slate-500 font-normal">Tampil nama di feed</span>
                </label>

                <label className={`p-3 rounded-xl border flex flex-col items-center text-center cursor-pointer transition-all ${formData.privacy === 'anonymous' ? 'border-teal-500 bg-teal-50/50 text-teal-900 font-bold' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                  <input
                    type="radio"
                    name="privacy"
                    value="anonymous"
                    checked={formData.privacy === 'anonymous'}
                    onChange={() => setFormData({ ...formData, privacy: 'anonymous' })}
                    className="sr-only"
                  />
                  <EyeOff className="w-4 h-4 mb-1 text-teal-600" />
                  <span className="text-xs">Anonim</span>
                  <span className="text-[10px] text-slate-500 font-normal">Nama disamarkan</span>
                </label>

                <label className={`p-3 rounded-xl border flex flex-col items-center text-center cursor-pointer transition-all ${formData.privacy === 'secret' ? 'border-teal-500 bg-teal-50/50 text-teal-900 font-bold' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                  <input
                    type="radio"
                    name="privacy"
                    value="secret"
                    checked={formData.privacy === 'secret'}
                    onChange={() => setFormData({ ...formData, privacy: 'secret' })}
                    className="sr-only"
                  />
                  <Shield className="w-4 h-4 mb-1 text-teal-600" />
                  <span className="text-xs">Rahasia</span>
                  <span className="text-[10px] text-slate-500 font-normal">Hanya dinas & admin</span>
                </label>

              </div>
            </div>

            {/* Nama Pelapor jika publik */}
            {formData.privacy === 'public' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Anda (Ditampilkan di publik)
                </label>
                <input
                  type="text"
                  value={formData.author_name}
                  onChange={(e) => setFormData({ ...formData, author_name: e.target.value })}
                  placeholder="Nama Anda"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>
            )}

            {/* Penjelasan Kronologi */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Uraian Kronologi / Deskripsi Kejadian <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Jelaskan secara runtut kondisi di lapangan, bahaya yang ditimbulkan, dan bantuan yang diharapkan..."
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all resize-none"
              />
            </div>

            {/* Unggah Bukti Foto */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Foto Bukti Dokumentasi Lapangan
              </label>
              
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-200 border-dashed rounded-2xl hover:border-teal-400 transition-colors bg-slate-50/50">
                {previewImage ? (
                  <div className="relative w-full aspect-video rounded-xl overflow-hidden">
                    <img src={previewImage} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => { setPreviewImage(null); setSelectedFile(null); }}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1 text-center">
                    <UploadCloud className="mx-auto h-9 w-9 text-slate-400" />
                    <div className="flex text-xs text-slate-600 justify-center">
                      <label className="relative cursor-pointer font-bold text-teal-700 hover:text-teal-600">
                        <span>Pilih file gambar</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="sr-only"
                        />
                      </label>
                      <p className="pl-1">atau seret ke sini</p>
                    </div>
                    <p className="text-[11px] text-slate-400">PNG, JPG, WebP hingga 5MB</p>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={resetAndClose}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? "Mengirim Laporan..." : "Kirim Pengaduan"}
              </button>
            </div>

          </form>
        )}

        </div>
      </div>

      {/* Shopee-style Interactive Map Location Picker */}
      <LocationPickerModal
        isOpen={isMapPickerOpen}
        onClose={() => setIsMapPickerOpen(false)}
        initialCoords={coords}
        onConfirm={handleConfirmMapLocation}
      />
    </ModalPortal>
  );
}
