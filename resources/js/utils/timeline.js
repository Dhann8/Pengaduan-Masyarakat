/**
 * Helper utilitas untuk memformat dan mengurutkan Riwayat Penanganan Pengaduan (Timeline)
 * Berurutan dari awal pelaporan hingga tahap akhir penanganan, dilengkapi tanggal dan waktu yang jelas.
 */

const STATUS_LABELS = {
  pending: 'Laporan Diajukan',
  submitted: 'Laporan Diterima',
  verified: 'Diverifikasi & Didisposisi',
  in_progress: 'Dalam Penanganan Petugas',
  resolved: 'Selesai Ditangani',
  rejected: 'Laporan Ditolak',
  closed: 'Aduan Ditutup'
};

/**
 * Konversi nilai tanggal / waktu ke timestamp milidetik untuk sorting
 */
export function parseTimeToMs(timeVal) {
  if (!timeVal) return 0;
  if (timeVal instanceof Date) return timeVal.getTime();

  const d = new Date(timeVal);
  if (!isNaN(d.getTime())) return d.getTime();

  // Parsing string tanggal format Indonesia, contoh: "03 Okt 2026, 06:15 WIB"
  if (typeof timeVal === 'string') {
    const monthsMap = {
      jan: 'Jan', feb: 'Feb', mar: 'Mar', apr: 'Apr',
      mei: 'May', may: 'May', jun: 'Jun', jul: 'Jul',
      agu: 'Aug', ags: 'Aug', aug: 'Aug',
      sep: 'Sep', okt: 'Oct', oct: 'Oct',
      nop: 'Nov', nov: 'Nov', des: 'Dec', dec: 'Dec'
    };
    let s = timeVal.replace(/wib|wita|wit/gi, '').trim();
    for (const [idMonth, enMonth] of Object.entries(monthsMap)) {
      const reg = new RegExp(`\\b${idMonth}\\b`, 'gi');
      if (reg.test(s)) {
        s = s.replace(reg, enMonth);
        break;
      }
    }
    const d2 = new Date(s);
    if (!isNaN(d2.getTime())) return d2.getTime();
  }

  return 0;
}

/**
 * Format tanggal dan waktu dalam standar bahasa Indonesia dengan penanda WIB
 * Contoh output: "20 Okt 2026, 13:25 WIB"
 */
export function formatDateTime(value, fallback = '-') {
  if (!value) return fallback;

  // Jika string sudah memiliki zona waktu WIB/WITA/WIT, kembalikan langsung
  if (typeof value === 'string' && /WIB|WITA|WIT/i.test(value)) {
    return value;
  }

  try {
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) {
      return String(value);
    }

    const datePart = new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(d);

    const timePart = new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(d).replace('.', ':');

    return `${datePart}, ${timePart} WIB`;
  } catch {
    return String(value);
  }
}

/**
 * Format tanggal menjadi dd/mm/yyyy (contoh: 30/11/2026)
 */
export function formatDateDMY(value, fallback = '-') {
  if (!value) return fallback;

  try {
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) {
      return String(value);
    }

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    return `${day}/${month}/${year}`;
  } catch {
    return String(value);
  }
}

/**
 * Petakan kode status ke label yang informatif
 */
export function mapStatusLabel(status, fallback = 'Pembaruan Status') {
  if (!status) return fallback;
  const key = String(status).toLowerCase().trim();
  return STATUS_LABELS[key] || status;
}

/**
 * Susun dan urutkan Riwayat Penanganan dari awal hingga akhir
 * @param {Object} complaint Objek pengaduan
 * @returns {Array} Array langkah riwayat penanganan berurutan awal -> akhir
 */
export function getComplaintTimeline(complaint) {
  if (!complaint) return [];

  const rawSteps = [];
  let originalIdx = 0;

  // 1. Cek apakah ada data responses (dari relasi backend database)
  const hasResponses = Array.isArray(complaint.responses) && complaint.responses.length > 0;
  // 2. Cek apakah ada data timeline (dari seeder / mock / state)
  const hasTimeline = Array.isArray(complaint.timeline) && complaint.timeline.length > 0;

  if (hasResponses) {
    // Periksa apakah sudah ada tahap awal 'pending' / pelaporan masuk
    const hasInitialStep = complaint.responses.some(
      (r) => r.status_after === 'pending' ||
        (r.message && /diajukan|laporan masuk/i.test(r.message)) ||
        (r.actor_name && /warga/i.test(r.actor_name))
    );

    if (!hasInitialStep) {
      // Tambahkan tahap awal jika belum tercatat di responses
      rawSteps.push({
        _order: originalIdx++,
        status: 'Laporan Diajukan',
        time: formatDateTime(complaint.created_at || complaint.incident_date),
        rawTime: complaint.created_at || complaint.incident_date,
        actor: complaint.author_display || 'Warga Pelapor',
        notes: complaint.description || 'Laporan pengaduan diajukan ke dalam sistem SIPEMAS.',
        proof_photo: complaint.before_image || complaint.thumbnail || (complaint.attachments && complaint.attachments[0]?.file_path) || null
      });
    }

    complaint.responses.forEach((r) => {
      let statusTitle = mapStatusLabel(r.status_after) || r.status;
      if (!statusTitle) {
        if (/tidak dapat diproses|ditolak/i.test(r.message || '')) {
          statusTitle = 'Laporan Ditolak';
        } else if (/diverifikasi|didisposisikan/i.test(r.message || '')) {
          statusTitle = 'Diverifikasi & Didisposisi';
        } else if (/selesai|tuntas/i.test(r.message || '')) {
          statusTitle = 'Selesai Ditangani';
        } else {
          statusTitle = complaint.status_label || 'Pembaruan Progres';
        }
      }

      let actorName = r.actor_name || r.user?.name;
      if (!actorName) {
        if (r.status_after === 'pending' || /warga|diajukan/i.test(r.message || '')) {
          actorName = 'Warga Pelapor';
        } else if (/admin|disposisi|diverifikasi/i.test(r.message || '')) {
          actorName = 'Admin SIPEMAS';
        } else {
          actorName = complaint.department?.name || 'Petugas Terkait';
        }
      }

      const noteText = r.message || r.notes || 'Pembaruan penanganan pengaduan.';
      const initialProof = (r.status_after === 'pending' || /diajukan/i.test(r.message || ''))
        ? (complaint.before_image || complaint.thumbnail || (complaint.attachments && complaint.attachments[0]?.file_path))
        : null;

      rawSteps.push({
        _order: originalIdx++,
        status: statusTitle,
        time: formatDateTime(r.created_at),
        rawTime: r.created_at,
        actor: actorName,
        notes: noteText,
        proof_photo: r.proof_image_path || r.proof_photo || initialProof || null
      });
    });
  } else if (hasTimeline) {
    complaint.timeline.forEach((t) => {
      rawSteps.push({
        _order: originalIdx++,
        status: mapStatusLabel(t.status) || t.status || 'Pembaruan Status',
        time: formatDateTime(t.time || t.created_at),
        rawTime: t.time || t.created_at,
        actor: t.actor || t.actor_name || 'Petugas Dinas Terkait',
        notes: t.notes || t.message || 'Laporan sedang ditindaklanjuti.',
        proof_photo: t.proof_photo || t.proof_image || null
      });
    });
  } else {
    // Fallback terstruktur jika belum ada catatan respons apapun
    rawSteps.push({
      _order: originalIdx++,
      status: 'Laporan Diajukan',
      time: formatDateTime(complaint.created_at || complaint.incident_date),
      rawTime: complaint.created_at || complaint.incident_date,
      actor: complaint.author_display || 'Warga Pelapor',
      notes: complaint.description || 'Laporan telah diajukan dan masuk ke antrean verifikasi sistem.',
      proof_photo: complaint.before_image || complaint.thumbnail || (complaint.attachments && complaint.attachments[0]?.file_path) || null
    });

    if (complaint.status && complaint.status !== 'pending' && complaint.status !== 'submitted') {
      const isResolved = complaint.status === 'resolved';
      const isRejected = complaint.status === 'rejected';

      rawSteps.push({
        _order: originalIdx++,
        status: complaint.status_label || mapStatusLabel(complaint.status),
        time: formatDateTime(complaint.updated_at || complaint.created_at),
        rawTime: complaint.updated_at || complaint.created_at,
        actor: complaint.department?.name || (isRejected ? 'Admin Verifikator' : 'Petugas Dinas Terkait'),
        notes: isResolved
          ? 'Penanganan masalah telah selesai dilaksanakan oleh tim teknis dinas di lapangan.'
          : (isRejected
              ? (complaint.rejection_reason || 'Laporan tidak dapat diproses lebih lanjut.')
              : 'Laporan telah divalidasi dan sedang dalam proses penanganan oleh dinas terkait.'),
        proof_photo: complaint.after_image || null
      });
    }
  }

  // Sorting strictly dari AWAL ke AKHIR (Ascending berdasarkan timestamp)
  rawSteps.sort((a, b) => {
    const timeA = parseTimeToMs(a.rawTime);
    const timeB = parseTimeToMs(b.rawTime);
    if (timeA !== 0 && timeB !== 0 && timeA !== timeB) {
      return timeA - timeB;
    }
    return a._order - b._order;
  });

  // Tandai tahap awal, progres, dan tahap akhir/terkini
  const totalSteps = rawSteps.length;
  return rawSteps.map((step, idx) => ({
    ...step,
    stepNumber: idx + 1,
    isInitial: idx === 0,
    isFinal: idx === totalSteps - 1,
    stageLabel: idx === 0 
      ? 'Tahap Awal' 
      : (idx === totalSteps - 1 ? (step.status.toLowerCase().includes('selesai') || complaint.status === 'resolved' ? 'Tahap Akhir (Selesai)' : 'Tahap Terkini') : `Tahap ${idx + 1}`)
  }));
}
