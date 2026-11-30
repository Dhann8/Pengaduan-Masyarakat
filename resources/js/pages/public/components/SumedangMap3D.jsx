import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  RotateCcw, 
  Play, 
  Pause, 
  Eye, 
  Compass, 
  Layers, 
  MapPin, 
  AlertTriangle, 
  Maximize2, 
  Sparkles,
  Mountain,
  Waves
} from 'lucide-react';

// Bounding box geografis Kabupaten Sumedang
// Min Lat: -7.05, Max Lat: -6.70
// Min Lng: 107.72, Max Lng: 108.18
const GEO_BOUNDS = {
  minLat: -7.05,
  maxLat: -6.70,
  minLng: 107.72,
  maxLng: 108.18,
};

// Konversi Latitude & Longitude ke koordinat lokal 3D (-1 s/d 1)
function geoTo3D(lat, lng) {
  const normX = (lng - GEO_BOUNDS.minLng) / (GEO_BOUNDS.maxLng - GEO_BOUNDS.minLng); // 0 (Barat/Jatinangor) s/d 1 (Timur/Jatigede/Tomo)
  const normZ = (lat - GEO_BOUNDS.minLat) / (GEO_BOUNDS.maxLat - GEO_BOUNDS.minLat); // 0 (Selatan/Wado) s/d 1 (Utara/Buahdua)

  const x3d = (normX - 0.5) * 2.6; // Rentang -1.3 s/d 1.3
  const z3d = (0.5 - normZ) * 2.2; // Rentang -1.1 (Utara) s/d 1.1 (Selatan)
  return { x: x3d, z: z3d };
}

// Landmark Ikonik Kabupaten Sumedang
const LANDMARKS_3D = [
  { name: 'Gunung Tampomas', alt: '1.684 MDPL', lat: -6.7722, lng: 107.9575, icon: '🌋', type: 'mountain' },
  { name: 'Waduk Jatigede', alt: '260 MDPL', lat: -6.8624, lng: 108.0934, icon: '🌊', type: 'lake' },
  { name: 'Alun-Alun Sumedang', alt: '440 MDPL', lat: -6.8587, lng: 107.9209, icon: '🏛️', type: 'city' },
  { name: 'Cadas Pangeran', alt: '640 MDPL', lat: -6.8872, lng: 107.8767, icon: '⚠️', type: 'pass' },
  { name: 'Kawasan Jatinangor', alt: '710 MDPL', lat: -6.9272, lng: 107.7736, icon: '🎓', type: 'campus' },
  { name: 'Tanjungsari', alt: '790 MDPL', lat: -6.9031, lng: 107.7981, icon: '🌾', type: 'subdistrict' },
];

export default function SumedangMap3D({ complaints = [], onSelectComplaint, activeMarkerId }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // Status Tampilan 3D
  const [themeMode, setThemeMode] = useState('cyber'); // 'cyber' | 'topo'
  const [isAutoRotate, setIsAutoRotate] = useState(true);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Camera & Interaction Refs
  const cameraRef = useRef({
    yaw: 0.35,          // Sudut rotasi horizontal (radian)
    pitch: 0.52,        // Sudut kemiringan vertikal (radian)
    distance: 3.2,      // Jarak zoom kamera
    targetX: 0,
    targetY: -0.15,
    targetZ: 0,
  });

  const mouseStateRef = useRef({
    isDragging: false,
    lastX: 0,
    lastY: 0,
  });

  const animFrameIdRef = useRef(null);
  const projectedMarkersRef = useRef([]);

  // Fungsi Profil Ketinggian Relatif Topografi Sumedang (Mesh Elevation Function)
  const getElevation = useCallback((x, z) => {
    // Pusat Tampomas di koordinat lokal 3D (Utara sedikit ke timur)
    const tampo3D = geoTo3D(-6.7722, 107.9575);
    const distTampo = Math.hypot(x - tampo3D.x, z - tampo3D.z);
    const tampoHill = Math.exp(-distTampo * distTampo * 6.5) * 0.95;

    // Pegunungan Manglayang / Geulis di Barat (Dekat Jatinangor & Sukasari)
    const manglayang3D = geoTo3D(-6.90, 107.75);
    const distMang = Math.hypot(x - manglayang3D.x, z - manglayang3D.z);
    const mangHill = Math.exp(-distMang * distMang * 7.0) * 0.75;

    // Tebing Cadas Pangeran (Punggungan bukit antara Pamulihan & Sumedang Selatan)
    const cadas3D = geoTo3D(-6.8872, 107.8767);
    const distCadas = Math.hypot(x - cadas3D.x, z - cadas3D.z);
    const cadasRidge = Math.exp(-distCadas * distCadas * 12.0) * 0.45;

    // Cekungan Waduk Jatigede (Depresi air di timur)
    const jati3D = geoTo3D(-6.8624, 108.0934);
    const distJati = Math.hypot(x - jati3D.x, z - jati3D.z);
    const jatiBasin = -Math.exp(-distJati * distJati * 9.0) * 0.30;

    // Kontur perbukitan bergelombang khas Sumedang (Priangan Timur)
    const waveNoise = Math.sin(x * 3.8 + 1.2) * Math.cos(z * 3.4) * 0.12 +
                      Math.sin(x * 7.5) * Math.cos(z * 6.8) * 0.04;

    const baseHeight = 0.15;
    return Math.max(0.01, baseHeight + tampoHill + mangHill + cadasRidge + jatiBasin + waveNoise);
  }, []);

  // Proyeksi 3D World Space ke 2D Screen Canvas
  const project3DtoScreen = useCallback((x, y, z, width, height, cam) => {
    // 1. Translasi relatif terhadap target
    const tx = x - cam.targetX;
    const ty = y - cam.targetY;
    const tz = z - cam.targetZ;

    // 2. Rotasi Yaw (sumbu Y)
    const cosY = Math.cos(cam.yaw);
    const sinY = Math.sin(cam.yaw);
    const x1 = tx * cosY - tz * sinY;
    const z1 = tx * sinY + tz * cosY;

    // 3. Rotasi Pitch (sumbu X)
    const cosP = Math.cos(cam.pitch);
    const sinP = Math.sin(cam.pitch);
    const y2 = ty * cosP - z1 * sinP;
    const z2 = ty * sinP + z1 * cosP + cam.distance;

    if (z2 <= 0.2) return null; // Di belakang kamera

    // 4. Prospektif Proyeksi
    const fov = 480;
    const sx = width / 2 + (x1 / z2) * fov;
    const sy = height / 2 - (y2 / z2) * fov;

    return { x: sx, y: sy, depth: z2 };
  }, []);

  // Main Render Loop WebGL/Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animTime = 0;

    // Handle high DPI display
    const resizeCanvas = () => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const render = () => {
      animTime += 0.02;

      // Auto-rotation orbit
      if (isAutoRotate && !mouseStateRef.current.isDragging) {
        cameraRef.current.yaw += 0.0035;
      }

      const container = containerRef.current;
      const width = container ? container.clientWidth : 800;
      const height = container ? container.clientHeight : 500;
      const cam = cameraRef.current;

      ctx.clearRect(0, 0, width, height);

      // 1. Background Sky & Radial Glow
      const bgGrad = ctx.createRadialGradient(
        width / 2, height / 2 - 40, 50,
        width / 2, height / 2, Math.max(width, height) * 0.7
      );

      if (themeMode === 'cyber') {
        bgGrad.addColorStop(0, '#0f172a'); // Slate 900
        bgGrad.addColorStop(0.5, '#090d16');
        bgGrad.addColorStop(1, '#020617'); // Slate 950
      } else {
        bgGrad.addColorStop(0, '#e0f2fe'); // Sky 100
        bgGrad.addColorStop(0.5, '#f8fafc'); // Slate 50
        bgGrad.addColorStop(1, '#f1f5f9'); // Slate 100
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Efek Bintang / Digital Floating Data Particles (Cyber Mode)
      if (themeMode === 'cyber') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        for (let i = 0; i < 35; i++) {
          const px = (Math.sin(i * 99 + animTime * 0.3) * 0.5 + 0.5) * width;
          const py = (Math.cos(i * 33 + animTime * 0.2) * 0.5 + 0.5) * height;
          ctx.beginPath();
          ctx.arc(px, py, (i % 3) * 0.6 + 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Render 3D Topographic Mesh Grid of Sumedang
      const gridRows = 28;
      const gridCols = 32;
      const xMin = -1.3, xMax = 1.3;
      const zMin = -1.1, zMax = 1.1;

      // Hitung koordinat titik mesh 3D
      const meshPoints = [];
      for (let r = 0; r <= gridRows; r++) {
        meshPoints[r] = [];
        const z = zMin + (r / gridRows) * (zMax - zMin);
        for (let c = 0; c <= gridCols; c++) {
          const x = xMin + (c / gridCols) * (xMax - xMin);
          const y = getElevation(x, z);
          const p = project3DtoScreen(x, y, z, width, height, cam);
          meshPoints[r][c] = { x, y, z, p };
        }
      }

      // Gambar Garis Kontur Grid & Permukaan Poligon
      ctx.lineWidth = 1;
      for (let r = 0; r < gridRows; r++) {
        for (let c = 0; c < gridCols; c++) {
          const p1 = meshPoints[r][c].p;
          const p2 = meshPoints[r][c + 1].p;
          const p3 = meshPoints[r + 1][c + 1].p;
          const p4 = meshPoints[r + 1][c].p;

          if (!p1 || !p2 || !p3 || !p4) continue;

          const avgY = (meshPoints[r][c].y + meshPoints[r + 1][c + 1].y) / 2;

          // Deteksi area Waduk Jatigede (x > 0.3 && z antara -0.2 s/d 0.3 dengan elevasi rendah)
          const midX = (meshPoints[r][c].x + meshPoints[r][c + 1].x) / 2;
          const midZ = (meshPoints[r][c].z + meshPoints[r + 1][c].z) / 2;
          const isJatigedeWater = midX > 0.35 && midX < 0.95 && midZ > -0.25 && midZ < 0.35 && avgY < 0.18;

          // Pewarnaan Berdasarkan Elevasi & Tema
          if (isJatigedeWater) {
            // Permukaan Air Waduk Jatigede
            const waterShimmer = Math.sin(animTime * 3 + midX * 10) * 0.05;
            ctx.fillStyle = themeMode === 'cyber'
              ? `rgba(6, 182, 212, ${0.45 + waterShimmer})` // Cyan Neon
              : `rgba(14, 116, 144, ${0.65 + waterShimmer})`; // Deep Cerulean
            ctx.strokeStyle = themeMode === 'cyber' ? 'rgba(34, 211, 238, 0.4)' : 'rgba(8, 145, 178, 0.5)';
          } else if (themeMode === 'cyber') {
            // Cyber Grid Elevation (Hijau Emerald ke Indigo ke Amber di Puncak)
            if (avgY > 0.65) {
              ctx.fillStyle = 'rgba(244, 63, 94, 0.22)'; // Puncak Tampomas
              ctx.strokeStyle = 'rgba(251, 113, 133, 0.6)';
            } else if (avgY > 0.35) {
              ctx.fillStyle = 'rgba(16, 185, 129, 0.16)'; // Lereng Hijau
              ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
            } else {
              ctx.fillStyle = 'rgba(30, 41, 59, 0.35)'; // Lembah Dataran
              ctx.strokeStyle = 'rgba(71, 85, 105, 0.35)';
            }
          } else {
            // Topografi Alami (Lush Priangan Highland Palette)
            if (avgY > 0.65) {
              ctx.fillStyle = 'rgba(180, 83, 9, 0.3)'; // Tebing Batu & Puncak
              ctx.strokeStyle = 'rgba(217, 119, 6, 0.7)';
            } else if (avgY > 0.35) {
              ctx.fillStyle = 'rgba(21, 128, 61, 0.35)'; // Hutan Pegunungan
              ctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
            } else {
              ctx.fillStyle = 'rgba(134, 239, 172, 0.3)'; // Lembah Subur
              ctx.strokeStyle = 'rgba(74, 222, 128, 0.45)';
            }
          }

          // Render Quad Polygon
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.lineTo(p4.x, p4.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // 3. Render Landmark 3D Floating Badges (Tampomas, Jatigede, Alun-alun, Cadas Pangeran, Jatinangor)
      LANDMARKS_3D.forEach((lm) => {
        const pos3D = geoTo3D(lm.lat, lm.lng);
        const y = getElevation(pos3D.x, pos3D.z);
        const sp = project3DtoScreen(pos3D.x, y + 0.18, pos3D.z, width, height, cam);
        if (!sp) return;

        // Tiang Cahaya Halus
        const baseSp = project3DtoScreen(pos3D.x, y, pos3D.z, width, height, cam);
        if (baseSp) {
          ctx.beginPath();
          ctx.strokeStyle = themeMode === 'cyber' ? 'rgba(56, 189, 248, 0.4)' : 'rgba(13, 148, 136, 0.4)';
          ctx.setLineDash([2, 2]);
          ctx.moveTo(baseSp.x, baseSp.y);
          ctx.lineTo(sp.x, sp.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Badge Container
        ctx.save();
        ctx.font = 'bold 10px system-ui, -apple-system, sans-serif';
        const labelText = `${lm.icon} ${lm.name}`;
        const textWidth = ctx.measureText(labelText).width;
        const boxWidth = textWidth + 16;
        const boxHeight = 22;

        ctx.fillStyle = themeMode === 'cyber' ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
        ctx.strokeStyle = themeMode === 'cyber' ? '#38bdf8' : '#0d9488';
        ctx.lineWidth = 1;

        // Rounded Box
        ctx.beginPath();
        ctx.roundRect(sp.x - boxWidth / 2, sp.y - boxHeight / 2, boxWidth, boxHeight, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = themeMode === 'cyber' ? '#f8fafc' : '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, sp.x, sp.y);
        ctx.restore();
      });

      // 4. Render Complaint Markers (Laporan Warga & Titik Bencana)
      const currentProjectedMarkers = [];

      complaints.forEach((comp) => {
        if (!comp.latitude || !comp.longitude) return;

        const pos3D = geoTo3D(comp.latitude, comp.longitude);
        const terrainY = getElevation(pos3D.x, pos3D.z);
        const floatY = terrainY + 0.22; // Melayang di atas topografi

        const groundPos = project3DtoScreen(pos3D.x, terrainY, pos3D.z, width, height, cam);
        const markerPos = project3DtoScreen(pos3D.x, floatY, pos3D.z, width, height, cam);

        if (!groundPos || !markerPos) return;

        const isEmergency = comp.category?.is_disaster;
        const isResolved = comp.status === 'resolved';
        const isSelected = comp.id === activeMarkerId;

        // Simpan titik proyeksi untuk interaksi hover/klik
        currentProjectedMarkers.push({
          complaint: comp,
          screenX: markerPos.x,
          screenY: markerPos.y,
          radius: 18,
          depth: markerPos.depth,
        });

        // Efek Radar / Gelombang Pulsa pada Tanah (Khusus Darurat/Bencana)
        if (isEmergency) {
          const pulseRadius = (Math.sin(animTime * 4 + comp.id) * 0.5 + 0.5) * 24 + 10;
          ctx.beginPath();
          ctx.arc(groundPos.x, groundPos.y, pulseRadius, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Tiang Proyeksi Vertikal Laser (Light Beam)
        ctx.beginPath();
        const beamGrad = ctx.createLinearGradient(groundPos.x, groundPos.y, markerPos.x, markerPos.y);
        if (isEmergency) {
          beamGrad.addColorStop(0, 'rgba(244, 63, 94, 0.2)');
          beamGrad.addColorStop(1, 'rgba(244, 63, 94, 0.9)');
        } else if (isResolved) {
          beamGrad.addColorStop(0, 'rgba(16, 185, 129, 0.2)');
          beamGrad.addColorStop(1, 'rgba(16, 185, 129, 0.9)');
        } else {
          beamGrad.addColorStop(0, 'rgba(245, 158, 11, 0.2)');
          beamGrad.addColorStop(1, 'rgba(245, 158, 11, 0.9)');
        }
        ctx.strokeStyle = beamGrad;
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.moveTo(groundPos.x, groundPos.y);
        ctx.lineTo(markerPos.x, markerPos.y);
        ctx.stroke();

        // Titik Kaki Proyeksi (Ground Anchor Point)
        ctx.beginPath();
        ctx.arc(groundPos.x, groundPos.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = isEmergency ? '#f43f5e' : isResolved ? '#10b981' : '#f59e0b';
        ctx.fill();

        // 3D Billboard Pin Mengambang
        ctx.save();
        const pinSize = isSelected ? 28 : 22;

        // Aura Cahaya Pin
        const glowGrad = ctx.createRadialGradient(markerPos.x, markerPos.y, 2, markerPos.x, markerPos.y, pinSize + 6);
        if (isEmergency) {
          glowGrad.addColorStop(0, 'rgba(244, 63, 94, 0.8)');
          glowGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
        } else if (isResolved) {
          glowGrad.addColorStop(0, 'rgba(16, 185, 129, 0.8)');
          glowGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        } else {
          glowGrad.addColorStop(0, 'rgba(245, 158, 11, 0.8)');
          glowGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        }
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(markerPos.x, markerPos.y, pinSize + 6, 0, Math.PI * 2);
        ctx.fill();

        // Pin Body
        ctx.beginPath();
        ctx.arc(markerPos.x, markerPos.y, pinSize / 2, 0, Math.PI * 2);
        ctx.fillStyle = isEmergency ? '#e11d48' : isResolved ? '#059669' : '#d97706';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.fill();
        ctx.stroke();

        // Emoji / Icon
        ctx.font = `${isSelected ? 14 : 11}px system-ui`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        const iconSymbol = isEmergency ? '🚨' : isResolved ? '✓' : '🚧';
        ctx.fillText(iconSymbol, markerPos.x, markerPos.y + 0.5);

        ctx.restore();
      });

      // Urutkan marker berdasarkan kedalaman z (painter's algorithm)
      currentProjectedMarkers.sort((a, b) => b.depth - a.depth);
      projectedMarkersRef.current = currentProjectedMarkers;

      animFrameIdRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [complaints, activeMarkerId, isAutoRotate, themeMode, getElevation, project3DtoScreen]);

  // Interaksi Mouse & Touch untuk Orbit Camera Controls
  const handleMouseDown = (e) => {
    mouseStateRef.current.isDragging = true;
    mouseStateRef.current.lastX = e.clientX;
    mouseStateRef.current.lastY = e.clientY;
  };

  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (mouseStateRef.current.isDragging) {
      const dx = e.clientX - mouseStateRef.current.lastX;
      const dy = e.clientY - mouseStateRef.current.lastY;
      mouseStateRef.current.lastX = e.clientX;
      mouseStateRef.current.lastY = e.clientY;

      cameraRef.current.yaw += dx * 0.007;
      cameraRef.current.pitch = Math.max(0.15, Math.min(1.25, cameraRef.current.pitch + dy * 0.007));
    } else {
      // Deteksi Hover Marker
      let found = null;
      for (const m of projectedMarkersRef.current) {
        const dist = Math.hypot(m.screenX - mouseX, m.screenY - mouseY);
        if (dist <= m.radius) {
          found = m.complaint;
          setTooltipPos({ x: m.screenX, y: m.screenY });
          break;
        }
      }
      setHoveredItem(found);
      canvas.style.cursor = found ? 'pointer' : 'grab';
    }
  };

  const handleMouseUp = () => {
    mouseStateRef.current.isDragging = false;
    const canvas = canvasRef.current;
    if (canvas) canvas.style.cursor = 'grab';
  };

  const handleClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    for (const m of projectedMarkersRef.current) {
      const dist = Math.hypot(m.screenX - mouseX, m.screenY - mouseY);
      if (dist <= m.radius) {
        onSelectComplaint?.(m.complaint);
        // Haluskan fokus kamera ke titik marker
        const pos3D = geoTo3D(m.complaint.latitude, m.complaint.longitude);
        cameraRef.current.targetX = pos3D.x * 0.4;
        cameraRef.current.targetZ = pos3D.z * 0.4;
        break;
      }
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    cameraRef.current.distance = Math.max(1.8, Math.min(5.2, cameraRef.current.distance + e.deltaY * 0.002));
  };

  // Sudut Pandang Presets
  const setPresetAngle = (preset) => {
    setIsAutoRotate(false);
    switch (preset) {
      case 'iso':
        cameraRef.current.yaw = 0.42;
        cameraRef.current.pitch = 0.58;
        cameraRef.current.distance = 3.2;
        cameraRef.current.targetX = 0;
        cameraRef.current.targetZ = 0;
        break;
      case 'top':
        cameraRef.current.yaw = 0;
        cameraRef.current.pitch = 1.22; // Hampir 90 derajat top-down
        cameraRef.current.distance = 2.8;
        cameraRef.current.targetX = 0;
        cameraRef.current.targetZ = 0;
        break;
      case 'horizon':
        cameraRef.current.yaw = -0.15;
        cameraRef.current.pitch = 0.22; // Low angle menghadap Gunung Tampomas
        cameraRef.current.distance = 3.0;
        cameraRef.current.targetX = 0;
        cameraRef.current.targetZ = 0.1;
        break;
      case 'reset':
      default:
        cameraRef.current.yaw = 0.35;
        cameraRef.current.pitch = 0.52;
        cameraRef.current.distance = 3.2;
        cameraRef.current.targetX = 0;
        cameraRef.current.targetZ = 0;
        setIsAutoRotate(true);
        break;
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[420px] select-none overflow-hidden bg-slate-950">
      
      {/* 3D Canvas Rendering Engine */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleClick}
        onWheel={handleWheel}
        className="w-full h-full block cursor-grab active:cursor-grabbing"
      />

      {/* Floating HUD Telemetry Header */}
      <div className="absolute top-3 left-3 z-20 pointer-events-none flex flex-col gap-1.5">
        <div className="flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/70 shadow-lg pointer-events-auto">
          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"></div>
          <span className="text-xs font-black text-white tracking-wide flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            3D DIGITAL TWIN KABUPATEN SUMEDANG
          </span>
        </div>

        <div className="bg-slate-900/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-slate-800 text-[10px] font-mono text-slate-300 max-w-xs">
          <div>Pusat: <strong className="text-cyan-300">6°51'28"S 107°55'36"E</strong> (Alun-alun)</div>
          <div className="text-slate-400 mt-0.5">Topografi: Lembah Cimanuk, Gn. Tampomas, Waduk Jatigede</div>
        </div>
      </div>

      {/* Action Toolbar Control & Angle Presets */}
      <div className="absolute top-3 right-3 z-20 flex flex-wrap items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-800 shadow-xl">
        
        {/* Auto Rotate Toggle */}
        <button
          onClick={() => setIsAutoRotate(!isAutoRotate)}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            isAutoRotate
              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
          title="Putar Otomatis 360°"
        >
          {isAutoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span className="hidden sm:inline">Tour 360°</span>
        </button>

        {/* Isometric 45 Preset */}
        <button
          onClick={() => setPresetAngle('iso')}
          className="px-2.5 py-1 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Sudut Isometrik 45 Derajat"
        >
          📐 45°
        </button>

        {/* Top-Down Preset */}
        <button
          onClick={() => setPresetAngle('top')}
          className="px-2.5 py-1 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Tampilan Atas (Top-Down)"
        >
          ⬇️ Top
        </button>

        {/* Horizon / Gunung Tampomas View */}
        <button
          onClick={() => setPresetAngle('horizon')}
          className="px-2.5 py-1 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Perspektif Kaki Gunung Tampomas"
        >
          🌋 Tampomas
        </button>

        {/* Reset Camera */}
        <button
          onClick={() => setPresetAngle('reset')}
          className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Reset Sudut Pandang"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-slate-700/80 mx-0.5" />

        {/* Theme Switcher: Cyber vs Topo */}
        <button
          onClick={() => setThemeMode(themeMode === 'cyber' ? 'topo' : 'cyber')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            themeMode === 'cyber'
              ? 'bg-slate-800 text-cyan-300 border border-cyan-500/30'
              : 'bg-emerald-800 text-emerald-200 border border-emerald-500/30'
          }`}
          title="Ganti Tema Model 3D"
        >
          {themeMode === 'cyber' ? '🌐 Cyber Glow' : '⛰️ Topografi'}
        </button>
      </div>

      {/* Floating Interactive Tooltip on Hover */}
      {hoveredItem && (
        <div 
          className="absolute z-30 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-3"
          style={{ left: `${tooltipPos.x}px`, top: `${tooltipPos.y}px` }}
        >
          <div className="bg-slate-900/95 backdrop-blur-xl border border-cyan-500/50 shadow-2xl rounded-2xl p-3 w-64 text-left animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between text-[10px] font-mono mb-1 text-slate-400">
              <span className="font-bold text-cyan-400">{hoveredItem.ticket_code}</span>
              <span className={`px-2 py-0.5 rounded-md font-bold uppercase ${
                hoveredItem.category?.is_disaster ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-800 text-slate-300'
              }`}>
                {hoveredItem.district || hoveredItem.region || 'Kab. Sumedang'}
              </span>
            </div>

            <h4 className="text-xs font-bold text-white line-clamp-2 leading-tight">
              {hoveredItem.title}
            </h4>

            <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-300">
              <span className="flex items-center gap-1 text-rose-400">
                <MapPin className="w-3 h-3" />
                <span className="truncate max-w-[130px]">{hoveredItem.location_name}</span>
              </span>
              <span className="font-bold text-cyan-300">
                Klik Detail 👉
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Controls Hint & Status Bar */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pointer-events-none">
        
        {/* Navigation Guidance Pill */}
        <div className="bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800/90 text-[11px] text-slate-400 flex items-center gap-3">
          <span>🖱️ <strong>Drag:</strong> Putar Kamera 360°</span>
          <span className="hidden sm:inline">•</span>
          <span className="hidden sm:inline">📜 <strong>Scroll:</strong> Zoom In/Out</span>
          <span className="hidden sm:inline">•</span>
          <span className="text-cyan-400">📍 <strong>Klik Pin:</strong> Lihat Laporan</span>
        </div>

        {/* Legend Indicator */}
        <div className="bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800/90 text-[11px] font-medium text-slate-300 flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
            🚨 Bencana
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            🚧 Penanganan
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            ✓ Tuntas
          </span>
        </div>

      </div>

    </div>
  );
}
