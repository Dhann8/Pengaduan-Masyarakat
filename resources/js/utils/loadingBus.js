/**
 * Global Loading Activity Bus untuk SIPEMAS (Production-Ready)
 * Melacak seluruh request API aktif secara terpusat:
 * - type 'fetch' (GET): memicu Top Progress Bar tanpa memblokir UI
 * - type 'mutation' (POST/PUT/PATCH/DELETE): memicu Top Progress Bar + Processing Overlay
 * Mendukung label kontekstual dan mode `silent` untuk background polling.
 */

const listeners = new Set();

let nextTaskId = 1;
const activeTasks = new Map();

function getSnapshot() {
  let fetchCount = 0;
  let mutationCount = 0;
  let latestMutationLabel = 'Memproses data...';
  let latestFetchLabel = 'Memuat data...';

  activeTasks.forEach((task) => {
    if (task.type === 'mutation') {
      mutationCount += 1;
      if (task.label) latestMutationLabel = task.label;
    } else {
      fetchCount += 1;
      if (task.label) latestFetchLabel = task.label;
    }
  });

  return {
    fetchCount,
    mutationCount,
    totalCount: fetchCount + mutationCount,
    isFetching: fetchCount > 0 || mutationCount > 0,
    isProcessing: mutationCount > 0,
    label: mutationCount > 0 ? latestMutationLabel : latestFetchLabel
  };
}

function emit() {
  const snapshot = getSnapshot();
  listeners.forEach((listener) => {
    try {
      listener(snapshot);
    } catch {
      // Abaikan listener error agar tidak mengganggu antrean request
    }
  });
}

export function startLoading({ type = 'fetch', label = null } = {}) {
  const id = nextTaskId++;
  activeTasks.set(id, { type, label });
  emit();

  let finished = false;
  return () => {
    if (finished) return;
    finished = true;
    activeTasks.delete(id);
    emit();
  };
}

export async function withLoading(asyncTask, options = {}) {
  const stop = startLoading({
    type: options.type || 'mutation',
    label: options.label || 'Memproses data...'
  });
  try {
    return await asyncTask();
  } finally {
    stop();
  }
}

export function subscribeLoading(listener) {
  listeners.add(listener);
  listener(getSnapshot());
  return () => {
    listeners.delete(listener);
  };
}

export function inferLoadingLabel(method = 'GET', url = '') {
  const m = String(method || 'GET').toUpperCase();
  const u = String(url || '').toLowerCase();

  if (m === 'GET') {
    if (u.includes('/complaints')) return 'Memuat data pengaduan...';
    if (u.includes('/departments')) return 'Memuat data instansi OPD...';
    if (u.includes('/categories')) return 'Memuat data kategori...';
    if (u.includes('/users')) return 'Memuat data pengguna...';
    if (u.includes('/region-clusters')) return 'Memuat data kluster wilayah...';
    if (u.includes('/districts')) return 'Memuat data kecamatan...';
    if (u.includes('/villages')) return 'Memuat data desa & kelurahan...';
    if (u.includes('/regions')) return 'Memuat data wilayah...';
    if (u.includes('/analytics')) return 'Menghitung analitik data...';
    if (u.includes('/notifications')) return 'Menyinkronkan notifikasi...';
    return 'Memuat data...';
  }

  if (u.includes('/verify')) return 'Memproses verifikasi & disposisi...';
  if (u.includes('/status') || u.includes('/progress')) return 'Menyimpan pembaruan progres...';
  if (u.includes('/auth/login')) return 'Memverifikasi kredensial masuk...';
  if (u.includes('/auth/register')) return 'Memproses pendaftaran akun...';
  if (u.includes('/auth/logout')) return 'Mengakhiri sesi akun...';
  if (u.includes('/support')) return 'Memperbarui dukungan warga...';
  if (u.includes('/rating')) return 'Menyimpan penilaian layanan...';
  if (u.includes('/notifications')) {
    if (m === 'DELETE') return 'Menghapus notifikasi...';
    return 'Memperbarui status notifikasi...';
  }

  if (m === 'DELETE') {
    if (u.includes('/complaints')) return 'Menghapus pengaduan (soft delete)...';
    if (u.includes('/departments')) return 'Menghapus instansi OPD...';
    if (u.includes('/categories')) return 'Menghapus kategori pengaduan...';
    if (u.includes('/users')) return 'Menghapus akun pengguna...';
    if (u.includes('/region-clusters')) return 'Menghapus kluster wilayah...';
    if (u.includes('/districts')) return 'Menghapus kecamatan...';
    if (u.includes('/villages')) return 'Menghapus desa/kelurahan...';
    if (u.includes('/regions')) return 'Menghapus wilayah...';
    return 'Menghapus data...';
  }

  if (m === 'POST') {
    if (u.includes('/complaints')) return 'Mengirim laporan pengaduan...';
    if (u.includes('/departments')) return 'Menyimpan instansi OPD baru...';
    if (u.includes('/categories')) return 'Menyimpan kategori baru...';
    if (u.includes('/users')) return 'Menyimpan akun pengguna baru...';
    if (u.includes('/region-clusters')) return 'Menyimpan kluster wilayah baru...';
    if (u.includes('/districts')) return 'Menyimpan kecamatan baru...';
    if (u.includes('/villages')) return 'Menyimpan desa/kelurahan baru...';
    if (u.includes('/regions')) return 'Menyimpan wilayah baru...';
    return 'Menyimpan data baru...';
  }

  if (m === 'PUT' || m === 'PATCH') {
    if (u.includes('/departments')) return 'Memperbarui data instansi OPD...';
    if (u.includes('/categories')) return 'Memperbarui data kategori...';
    if (u.includes('/users')) return 'Memperbarui data akun pengguna...';
    if (u.includes('/region-clusters')) return 'Memperbarui kluster wilayah...';
    if (u.includes('/districts')) return 'Memperbarui data kecamatan...';
    if (u.includes('/villages')) return 'Memperbarui data desa/kelurahan...';
    if (u.includes('/regions')) return 'Memperbarui data wilayah...';
    return 'Menyimpan perubahan data...';
  }

  return 'Memproses data...';
}
