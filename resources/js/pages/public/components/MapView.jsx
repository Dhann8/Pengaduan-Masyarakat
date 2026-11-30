import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { 
  MapPin, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Navigation, 
  ExternalLink, 
  Globe, 
  Compass, 
  Maximize2,
  Box,
  Layers,
  Sparkles
} from 'lucide-react';
import SumedangMap3D from './SumedangMap3D';

const sumedangDistricts = [
  { 
    id: "all", 
    name: "Kab. Sumedang (Semua)", 
    bounds: [[-7.10, 107.70], [-6.65, 108.25]], 
    center: [-6.8580, 107.9267], 
    zoom: 11,
    desc: "Wilayah administratif 26 kecamatan Kabupaten Sumedang" 
  },
  { 
    id: "sumedang-selatan", 
    name: "Sumedang Selatan", 
    center: [-6.8615, 107.9230], 
    zoom: 14,
    desc: "Pusat pemerintahan Alun-alun, Regol, Kotakulon" 
  },
  { 
    id: "sumedang-utara", 
    name: "Sumedang Utara", 
    center: [-6.8420, 107.9215], 
    zoom: 14,
    desc: "Kawasan perdagangan Kotakaler, Situ, Kebonhurip" 
  },
  { 
    id: "jatinangor", 
    name: "Jatinangor", 
    center: [-6.9272, 107.7736], 
    zoom: 14,
    desc: "Kawasan pendidikan Unpad/ITB/IPDN, perbatasan Bandung" 
  },
  { 
    id: "tanjungsari", 
    name: "Tanjungsari", 
    center: [-6.9031, 107.7981], 
    zoom: 14,
    desc: "Pusat agribisnis dan pasar induk Tanjungsari" 
  },
  { 
    id: "cadas-pangeran", 
    name: "Cadas Pangeran", 
    center: [-6.8872, 107.8767], 
    zoom: 14,
    desc: "Jalur legendaris tebing batu rawan longsor Pamulihan" 
  },
  { 
    id: "jatigede", 
    name: "Jatigede & Waduk", 
    center: [-6.8624, 108.0934], 
    zoom: 13,
    desc: "Kawasan bendungan Waduk Jatigede dan pariwisata perairan" 
  },
  { 
    id: "cimalaka", 
    name: "Cimalaka / Tampomas", 
    center: [-6.8150, 107.9450], 
    zoom: 13,
    desc: "Kaki Gunung Tampomas, jalur Cimalaka - Paseh" 
  },
  { 
    id: "situraja", 
    name: "Situraja", 
    center: [-6.8860, 108.0160], 
    zoom: 14,
    desc: "Sentra kerajinan dan jalur lingkar Sumedang Timur" 
  },
  { 
    id: "darmaraja", 
    name: "Darmaraja", 
    center: [-6.9020, 108.0820], 
    zoom: 14,
    desc: "Kawasan pesisir lingkar selatan Waduk Jatigede" 
  },
  { 
    id: "wado", 
    name: "Wado", 
    center: [-6.9530, 108.0950], 
    zoom: 14,
    desc: "Kawasan ujung selatan Sumedang berbatasan dengan Kab. Garut" 
  },
  { 
    id: "tomo", 
    name: "Tomo / Cisumdawu", 
    center: [-6.7780, 108.1320], 
    zoom: 13,
    desc: "Jalur arteri Cirebon dan akses junction Tol Cisumdawu" 
  },
  { 
    id: "buahdua", 
    name: "Buahdua", 
    center: [-6.7350, 107.9860], 
    zoom: 13,
    desc: "Kawasan lereng utara Tampomas dan perbatasan Indramayu" 
  },
  { 
    id: "rancakalong", 
    name: "Rancakalong", 
    center: [-6.8410, 107.8420], 
    zoom: 13,
    desc: "Kawasan budaya Pasirbiru dan perkebunan pegunungan" 
  }
];

export default function MapView({ complaints, onSelectComplaint }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);

  // Mode Tampilan: '2d' (Peta Leaflet GIS) | '3d' (Digital Twin Topografi)
  const [viewDimension, setViewDimension] = useState('2d');

  const [activeMarker, setActiveMarker] = useState(complaints[0] || null);
  const [selectedRegion, setSelectedRegion] = useState('all');

  // Tile configuration based on style (Voyager, OSM, Satelit Esri)
  const [mapStyle, setMapStyle] = useState('voyager');
  const tileLayerRef = useRef(null);
  const cartoApiKey = import.meta.env.VITE_CARTO_API_KEY || 'cb1_48aa_1_9cf9ab577c12c10a32c9bb37';

  const getTileConfig = (style) => {
    switch (style) {
      case 'osm':
        return {
          url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19,
          subdomains: 'abc'
        };
      case 'satellite':
        return {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          attribution: '&copy; Esri &mdash; Citra Satelit Geospasial Sumedang',
          maxZoom: 18,
          subdomains: ''
        };
      case 'voyager':
      default:
        return {
          url: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${cartoApiKey}`,
          attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap Kab. Sumedang',
          maxZoom: 19,
          subdomains: 'abcd'
        };
    }
  };

  // Initialize Leaflet 2D Map (Focused on Kabupaten Sumedang)
  useEffect(() => {
    if (viewDimension !== '2d') return;
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Pusat Kabupaten Sumedang (Alun-alun & Pusat Kota)
    const sumedangCenter = [-6.8580, 107.9267];
    const initialZoom = 12;

    // Batasan wilayah Kabupaten Sumedang agar fokus di daerah Sumedang
    const sumedangBounds = L.latLngBounds(
      L.latLng(-7.15, 107.65), // Southwest (Perbatasan Garut/Bandung)
      L.latLng(-6.55, 108.28)  // Northeast (Perbatasan Indramayu/Majalengka)
    );

    const map = L.map(mapContainerRef.current, {
      center: sumedangCenter,
      zoom: initialZoom,
      minZoom: 10,
      maxZoom: 18,
      maxBounds: sumedangBounds,
      maxBoundsViscosity: 0.8,
      zoomControl: true,
      attributionControl: false,
    });

    const initialTile = getTileConfig(mapStyle);
    const tileLayer = L.tileLayer(initialTile.url, {
      maxZoom: initialTile.maxZoom,
      subdomains: initialTile.subdomains,
    }).addTo(map);

    tileLayerRef.current = tileLayer;

    // Attribution
    L.control.attribution({ position: 'bottomright' })
      .addAttribution('&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap &bull; Pemkab Sumedang')
      .addTo(map);

    // Layer group for complaint markers
    const markersGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = markersGroup;
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [viewDimension]);

  // Handle Map Style Switch (Voyager vs OSM vs Satellite)
  const handleChangeMapStyle = (newStyle) => {
    setMapStyle(newStyle);
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const config = getTileConfig(newStyle);
    const newTile = L.tileLayer(config.url, {
      maxZoom: config.maxZoom,
      subdomains: config.subdomains,
    }).addTo(map);

    tileLayerRef.current = newTile;
  };

  // Update Markers when complaints change
  useEffect(() => {
    if (viewDimension !== '2d') return;
    const map = mapInstanceRef.current;
    const markersGroup = markersLayerRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();

    complaints.forEach((item) => {
      if (!item.latitude || !item.longitude) return;

      const isDisaster = item.category?.is_disaster;
      const isResolved = item.status === 'resolved';

      let bgClass = isDisaster
        ? 'bg-rose-600 text-white shadow-rose-500/50'
        : isResolved
        ? 'bg-emerald-600 text-white shadow-emerald-500/50'
        : 'bg-amber-500 text-white shadow-amber-500/50';

      let pulseHtml = isDisaster
        ? `<span class="animate-ping absolute -inset-1 rounded-full bg-rose-400 opacity-75"></span>`
        : '';

      const customIcon = L.divIcon({
        className: 'custom-leaflet-marker',
        html: `
          <div class="relative flex items-center justify-center cursor-pointer group">
            ${pulseHtml}
            <div class="relative w-8 h-8 rounded-full ${bgClass} shadow-lg border-2 border-white flex items-center justify-center font-bold text-xs transform group-hover:scale-110 transition-transform">
              ${isDisaster ? '🚨' : isResolved ? '✓' : '🚧'}
            </div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -18],
      });

      const marker = L.marker([item.latitude, item.longitude], { icon: customIcon });

      // Popup Content
      const popupHtml = `
        <div style="width: 250px; font-family: inherit;">
          <div style="height: 110px; overflow: hidden; background: #f1f5f9; position: relative; border-radius: 8px 8px 0 0;">
            <img src="${item.thumbnail || item.before_image || 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80'}" alt="${item.title}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80';" />
            <span style="position: absolute; top: 6px; left: 6px; background: rgba(0,0,0,0.75); color: white; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; text-transform: uppercase;">
              ${item.category?.name || 'Laporan'}
            </span>
          </div>
          <div style="padding: 10px 12px;">
            <div style="font-size: 10px; color: #0d9488; font-family: monospace; font-weight: bold; margin-bottom: 2px;">
              ${item.ticket_code} &bull; ${item.district || 'Kab. Sumedang'}
            </div>
            <h4 style="font-size: 12px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
              ${item.title}
            </h4>
            <div style="font-size: 11px; color: #475569; display: flex; align-items: center; gap: 4px; margin-bottom: 8px;">
              <span>📍</span> <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.location_name}</span>
            </div>
            <button id="btn-popup-${item.id}" style="width: 100%; background: #0d9488; color: white; border: none; padding: 6px 10px; border-radius: 8px; font-size: 11px; font-weight: bold; cursor: pointer; transition: background 0.2s;">
              Buka Detail & Penanganan
            </button>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);

      marker.on('click', () => {
        setActiveMarker(item);
      });

      marker.on('popupopen', () => {
        const btn = document.getElementById(`btn-popup-${item.id}`);
        if (btn) {
          btn.onclick = () => onSelectComplaint(item);
        }
      });

      markersGroup.addLayer(marker);
    });
  }, [complaints, onSelectComplaint, viewDimension]);

  // Handle District / Kecamatan Quick Zoom
  const handleSelectRegion = (region) => {
    setSelectedRegion(region.id);
    const map = mapInstanceRef.current;
    if (!map) return;

    if (region.id === 'all') {
      map.flyTo([-6.8580, 107.9267], 11, { duration: 1.5 });
    } else {
      map.flyTo(region.center, region.zoom, { duration: 1.2 });
    }
  };

  // Select complaint from 3D model
  const handleSelectFrom3D = (comp) => {
    setActiveMarker(comp);
    onSelectComplaint?.(comp);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm p-4 sm:p-6">
      
      {/* Map Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-600 animate-pulse"></span>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Globe className="w-5 h-5 text-teal-600" />
              Peta Geospasial Pengaduan & Kedaruratan Kabupaten Sumedang
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Pantauan laporan masyarakat dan sebaran titik bencana terverifikasi di wilayah 26 kecamatan Kabupaten Sumedang.
          </p>
        </div>

        {/* 2D vs 3D Mode Dimension Switcher */}
        <div className="flex items-center gap-2 self-start lg:self-auto shrink-0">
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200/90 shadow-2xs">
            <button
              onClick={() => setViewDimension('2d')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewDimension === '2d'
                  ? 'bg-white text-teal-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-teal-600" />
              <span>Peta 2D GIS</span>
            </button>
            <button
              onClick={() => setViewDimension('3d')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewDimension === '3d'
                  ? 'bg-slate-900 text-cyan-300 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Box className="w-3.5 h-3.5 text-cyan-400" />
              <span>Model 3D Digital Twin</span>
              <span className="px-1.5 py-0.2 bg-cyan-500/20 text-cyan-300 rounded text-[9px] font-black uppercase tracking-wider">3D</span>
            </button>
          </div>
        </div>
      </div>

      {/* Map Filter Controls Bar (Khusus Mode 2D GIS) */}
      {viewDimension === '2d' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
          
          {/* Quick Kecamatan Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5" />
              Kecamatan:
            </span>
            {sumedangDistricts.map((region) => (
              <button
                key={region.id}
                onClick={() => handleSelectRegion(region)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedRegion === region.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
                title={region.desc}
              >
                {region.name}
              </button>
            ))}
          </div>

          {/* Map Layer Style Switcher (Voyager, OSM, Satellite) */}
          <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl self-start sm:self-auto text-xs font-semibold text-slate-600 shrink-0">
            <button
              onClick={() => handleChangeMapStyle('voyager')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                mapStyle === 'voyager' ? 'bg-white text-teal-800 shadow-xs font-bold' : 'hover:text-slate-900'
              }`}
              title="Peta Halus Voyager (Carto)"
            >
              🗺️ Voyager
            </button>
            <button
              onClick={() => handleChangeMapStyle('osm')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                mapStyle === 'osm' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'hover:text-slate-900'
              }`}
              title="OpenStreetMap Standar"
            >
              🌐 OpenStreetMap
            </button>
            <button
              onClick={() => handleChangeMapStyle('satellite')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                mapStyle === 'satellite' ? 'bg-white text-sky-800 shadow-xs font-bold' : 'hover:text-slate-900'
              }`}
              title="Citra Satelit Geospasial Esri"
            >
              🛰️ Satelit
            </button>
          </div>

        </div>
      )}

      {/* Map Canvas + Sidebar Card Container */}
      <div className="relative w-full h-[500px] sm:h-[560px] rounded-2xl border border-slate-200 overflow-hidden flex flex-col md:flex-row bg-slate-900">
        
        {/* Map Viewport Area */}
        <div className="relative flex-1 h-full min-h-[320px]">
          
          {/* 2D Leaflet Map */}
          {viewDimension === '2d' ? (
            <div className="relative w-full h-full">
              <div ref={mapContainerRef} className="w-full h-full" />

              {/* Reset Zoom Button */}
              <div className="absolute top-4 left-4 z-[400] flex flex-col gap-2">
                <button
                  onClick={() => handleSelectRegion(sumedangDistricts[0])}
                  className="px-3 py-1.5 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-md text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Kembali ke tampilan seluruh Kabupaten Sumedang"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-teal-600" />
                  <span>Reset Fokus Kab. Sumedang</span>
                </button>
              </div>
            </div>
          ) : (
            /* 3D Digital Twin WebGL Map */
            <SumedangMap3D 
              complaints={complaints}
              onSelectComplaint={handleSelectFrom3D}
              activeMarkerId={activeMarker?.id}
            />
          )}

        </div>

        {/* Selected Complaint Detail on the Right */}
        {activeMarker && (
          <div className="w-full md:w-80 lg:w-96 bg-white p-5 border-t md:border-t-0 md:border-l border-slate-200 flex flex-col justify-between overflow-y-auto shrink-0 shadow-lg md:shadow-none z-10">
            <div>
              
              {/* Media Thumbnail */}
              <div className="relative aspect-video rounded-xl overflow-hidden mb-3 bg-slate-100 border border-slate-200">
                <img
                  src={activeMarker.thumbnail || activeMarker.before_image || 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80'}
                  alt={activeMarker.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80';
                  }}
                />
                <span className={`absolute top-2 left-2 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs ${
                  activeMarker.category?.is_disaster
                    ? 'bg-rose-600/90 text-white'
                    : 'bg-black/70 text-white'
                }`}>
                  {activeMarker.category?.name || 'Pengaduan'}
                </span>

                <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white/90 text-slate-800 shadow-2xs">
                  {activeMarker.district || 'Kab. Sumedang'}
                </span>
              </div>

              {/* Title & Status */}
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                <span className="font-mono font-bold text-teal-700">{activeMarker.ticket_code}</span>
                <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                  activeMarker.status === 'resolved'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {activeMarker.status_label}
                </span>
              </div>

              <h4 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">
                {activeMarker.title}
              </h4>

              <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                {activeMarker.description}
              </p>

              {/* Info Details */}
              <div className="mt-3 space-y-1.5 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                  <span className="line-clamp-2 font-medium text-slate-800">{activeMarker.location_name}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500 pt-1 border-t border-slate-200/60">
                  <span>Dinas: <strong className="text-slate-800">{activeMarker.department?.name || 'Instansi Terkait'}</strong></span>
                </div>
                {activeMarker.elevation_mdpl && (
                  <div className="text-[11px] text-teal-700 font-medium">
                    Ketinggian Lokasi: <strong>{activeMarker.elevation_mdpl} MDPL</strong>
                  </div>
                )}
              </div>

            </div>

            {/* Action */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">
                ❤️ {activeMarker.support_count || 0} Warga Terdampak
              </span>

              <button
                onClick={() => onSelectComplaint(activeMarker)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-600/20 transition-all cursor-pointer"
              >
                <span>Dokumentasi Lengkap</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
