import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import { X, MapPin, Navigation, Check, Loader2, Plus, Minus } from 'lucide-react';
import ModalPortal from './ModalPortal';

export default function LocationPickerModal({
  isOpen,
  onClose,
  initialCoords,
  onConfirm,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const geocodeTimeoutRef = useRef(null);

  const [coords, setCoords] = useState(() => ({
    latitude: initialCoords?.latitude ?? -6.8580,
    longitude: initialCoords?.longitude ?? 107.9267,
  }));
  const [isMoving, setIsMoving] = useState(false);
  const [addressName, setAddressName] = useState('');
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // Fungsi reverse geocode dari OpenStreetMap Nominatim dengan debounce
  const fetchAddress = useCallback((lat, lng) => {
    if (geocodeTimeoutRef.current) {
      clearTimeout(geocodeTimeoutRef.current);
    }
    setIsLoadingAddress(true);

    geocodeTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
          {
            headers: {
              'Accept-Language': 'id',
            },
          }
        );
        const data = await res.json();
        if (data && data.address) {
          const a = data.address;
          const road = a.road || a.pedestrian || a.suburb || a.village || a.neighbourhood || '';
          const district = a.city_district || a.county || a.town || a.city || 'Kab. Sumedang';
          const combined = [road, district].filter(Boolean).join(', ');
          setAddressName(combined || data.display_name.split(',').slice(0, 3).join(', '));
        } else if (data && data.display_name) {
          setAddressName(data.display_name.split(',').slice(0, 3).join(', '));
        }
      } catch (err) {
        console.warn('Gagal mengambil nama alamat:', err);
      } finally {
        setIsLoadingAddress(false);
      }
    }, 450);
  }, []);

  // Inisialisasi peta Leaflet saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;

    const startLat = initialCoords?.latitude ?? -6.8580;
    const startLng = initialCoords?.longitude ?? 107.9267;
    setCoords({ latitude: startLat, longitude: startLng });
    fetchAddress(startLat, startLng);

    const timer = setTimeout(() => {
      if (!mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = L.map(mapContainerRef.current, {
        center: [startLat, startLng],
        zoom: 17,
        minZoom: 10,
        maxZoom: 19,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(map);

      // Event saat peta digeser (seperti Shopee pin animasi)
      map.on('movestart', () => {
        setIsMoving(true);
      });

      map.on('move', () => {
        const center = map.getCenter();
        setCoords({
          latitude: Number(center.lat.toFixed(7)),
          longitude: Number(center.lng.toFixed(7)),
        });
      });

      map.on('moveend', () => {
        setIsMoving(false);
        const center = map.getCenter();
        const lat = Number(center.lat.toFixed(7));
        const lng = Number(center.lng.toFixed(7));
        setCoords({ latitude: lat, longitude: lng });
        fetchAddress(lat, lng);
      });

      // Klik peta untuk menggeser ke titik tersebut
      map.on('click', (e) => {
        map.panTo(e.latlng, { animate: true });
      });

      mapInstanceRef.current = map;
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      if (geocodeTimeoutRef.current) clearTimeout(geocodeTimeoutRef.current);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isOpen, initialCoords, fetchAddress]);

  // Tombol Re-center ke Lokasi GPS Sekarang
  const handleRecenterToGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const lat = Number(pos.coords.latitude.toFixed(7));
        const lng = Number(pos.coords.longitude.toFixed(7));
        setCoords({ latitude: lat, longitude: lng });
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([lat, lng], 18, { animate: true });
        }
        fetchAddress(lat, lng);
      },
      (err) => {
        setIsLocating(false);
        console.warn('Gagal mendeteksi GPS ulang:', err);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleZoomIn = () => {
    if (mapInstanceRef.current) mapInstanceRef.current.zoomIn();
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) mapInstanceRef.current.zoomOut();
  };

  const handleConfirmLocation = () => {
    onConfirm({
      latitude: coords.latitude,
      longitude: coords.longitude,
      addressText: addressName,
      accuracy: 1, // Pinpoint manual akurasi 1m
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <ModalPortal isOpen={isOpen}>
      <div className="fixed inset-0 z-[10000] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
        <div className="relative bg-white w-full max-w-2xl h-[92vh] sm:h-[85vh] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
          
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-white z-10 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200/80 text-teal-600 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-rose-500" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  Tentukan Titik Lokasi Tepat
                </h3>
                <p className="text-[11px] text-slate-500 truncate">
                  Geser peta untuk memosisikan pin tepat di titik kejadian (seperti Shopee)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-2"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Area Peta Interaktif Leaflet */}
          <div className="relative flex-1 w-full bg-slate-100 overflow-hidden">
            {/* Map Container */}
            <div ref={mapContainerRef} className="w-full h-full z-0" />

            {/* Shopee-style Floating Center Pin */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full pointer-events-none z-20 flex flex-col items-center">
              
              {/* Tooltip Mengambang di atas Pin */}
              <div className={`mb-1.5 px-3 py-1 rounded-full text-[11px] font-bold text-white shadow-lg whitespace-nowrap transition-all duration-200 ${
                isMoving ? 'bg-slate-900/90 scale-95 opacity-80' : 'bg-rose-600 shadow-rose-600/30 scale-100 opacity-100'
              }`}>
                {isMoving ? 'Menggeser peta...' : 'Titik Lokasi Kejadian'}
              </div>

              {/* Pin Icon with Shopee Bounce Effect */}
              <div className={`transition-transform duration-200 ease-out origin-bottom ${
                isMoving ? '-translate-y-3 scale-110' : 'translate-y-0 scale-100'
              }`}>
                <div className="relative flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-rose-600 shadow-xl shadow-rose-600/40 flex items-center justify-center border-2 border-white">
                    <div className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
                  </div>
                  {/* Ujung lancip pin */}
                  <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-rose-600" />
                </div>
              </div>

              {/* Bayangan Pin di Peta */}
              <div className={`w-4 h-1.5 bg-black/35 rounded-full blur-[1px] mt-1 transition-all duration-200 ${
                isMoving ? 'scale-75 opacity-30' : 'scale-100 opacity-70'
              }`} />
            </div>

            {/* Floating Map Controls: Re-center & Zoom */}
            <div className="absolute right-4 bottom-4 z-20 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleRecenterToGps}
                disabled={isLocating}
                title="Kembali ke lokasi GPS saya"
                className="w-10 h-10 rounded-xl bg-white shadow-lg border border-slate-200 text-slate-700 hover:text-teal-600 hover:bg-slate-50 flex items-center justify-center transition-all cursor-pointer disabled:opacity-60"
              >
                <Navigation className={`w-4 h-4 ${isLocating ? 'animate-spin text-teal-600' : ''}`} />
              </button>

              <div className="flex flex-col rounded-xl bg-white shadow-lg border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={handleZoomIn}
                  title="Perbesar"
                  className="w-10 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-50 border-b border-slate-100 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleZoomOut}
                  title="Perkecil"
                  className="w-10 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Petunjuk Interaktif di Sudut Kiri Atas */}
            <div className="absolute left-3 top-3 z-20 bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm text-[11px] text-slate-700 font-medium hidden sm:block">
              Geser peta atau klik untuk menempatkan pin
            </div>
          </div>

          {/* Bottom Card: Alamat Terpilih, Koordinat & Tombol Konfirmasi */}
          <div className="p-4 sm:p-5 bg-white border-t border-slate-100 z-10 shrink-0 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-0.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span className="truncate">Perkiraan Area:</span>
                  {isLoadingAddress && <Loader2 className="w-3 h-3 animate-spin text-teal-600 shrink-0" />}
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                  {addressName || 'Mengambil data jalan / area sekitar...'}
                </div>
              </div>

              <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 self-start sm:self-auto shrink-0">
                <span className="text-teal-700 font-bold">Titik:</span>
                <span>{coords.latitude}, {coords.longitude}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmLocation}
                className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-md shadow-teal-600/20 transition-all cursor-pointer flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>Gunakan Titik Lokasi Ini</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </ModalPortal>
  );
}
