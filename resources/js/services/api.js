/**
 * API Service Client for SIPEMAS
 * Menghubungkan seluruh modul antarmuka ke endpoint RESTful backend Laravel & MySQL.
 */
import { inferLoadingLabel, startLoading } from '../utils/loadingBus';

const BASE_URL = '/api/v1';

const ADMIN_TOKEN_KEY = 'sipemas_admin_token';
export const CITIZEN_TOKEN_KEY = 'sipemas_citizen_token';
export const CITIZEN_USER_KEY = 'sipemas_citizen_user';

const getHeaders = (isMultipart = false, tokenKey = ADMIN_TOKEN_KEY) => {
  const headers = {
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  };

  if (!isMultipart) {
    headers['Content-Type'] = 'application/json';
  }

  const token = typeof window !== 'undefined' ? localStorage.getItem(tokenKey) : null;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

// Generic fetch wrapper with graceful error handling & global loading tracker
async function request(url, options = {}) {
  const { silent = false, loadingLabel = null, ...fetchOptions } = options;
  const method = (fetchOptions.method || 'GET').toUpperCase();
  const isMutation = method !== 'GET' && method !== 'HEAD';

  const stopLoading = silent
    ? null
    : startLoading({
        type: isMutation ? 'mutation' : 'fetch',
        label: loadingLabel || inferLoadingLabel(method, url)
      });

  try {
    const res = await fetch(url, fetchOptions);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = new Error(data.message || 'Terjadi kesalahan pada server');
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  } catch (err) {
    console.warn(`API Error [${method} ${url}]:`, err);
    throw err;
  } finally {
    if (stopLoading) stopLoading();
  }
}

export const api = {
  // ==========================================
  // PUBLIC ENDPOINTS
  // ==========================================
  getPublicComplaints: async (params = {}) => {
    const q = new URLSearchParams(params).toString();
    const res = await request(`${BASE_URL}/public/complaints${q ? `?${q}` : ''}`, {
      headers: getHeaders()
    });
    // Support pagination or array
    return res.data?.data || res.data || [];
  },

  getPublicComplaint: async (ticketCode) => {
    const res = await request(`${BASE_URL}/public/complaints/${ticketCode}`, {
      headers: getHeaders()
    });
    return res.data;
  },

  getDisasterAlerts: async () => {
    const res = await request(`${BASE_URL}/public/disaster-alerts`, {
      headers: getHeaders()
    });
    return res.data || [];
  },

  getMapMarkers: async () => {
    const res = await request(`${BASE_URL}/public/map-markers`, {
      headers: getHeaders()
    });
    return res.data || [];
  },

  getPublicStatistics: async () => {
    const res = await request(`${BASE_URL}/public/statistics`, {
      headers: getHeaders()
    });
    return res.data;
  },

  getPublicCategories: async () => {
    const res = await request(`${BASE_URL}/public/categories`, {
      headers: getHeaders()
    });
    return res.data || [];
  },

  getPublicDepartments: async () => {
    const res = await request(`${BASE_URL}/public/departments`, {
      headers: getHeaders()
    });
    return res.data || [];
  },

  getPublicDistricts: async () => {
    const res = await request(`${BASE_URL}/public/districts`, {
      headers: getHeaders()
    });
    return res.data || [];
  },

  getPublicVillages: async (districtId) => {
    const res = await request(`${BASE_URL}/public/districts/${districtId}/villages`, {
      headers: getHeaders()
    });
    return res.data || [];
  },

  trackTicket: async (ticketCode) => {
    const res = await request(`${BASE_URL}/track/${ticketCode}`, {
      headers: getHeaders()
    });
    return res.data;
  },

  toggleSupport: async (ticketCode) => {
    const res = await request(`${BASE_URL}/public/complaints/${ticketCode}/support`, {
      method: 'POST',
      headers: getHeaders()
    });
    return res;
  },

  submitComplaint: async (payload) => {
    const isFormData = payload instanceof FormData;
    const res = await request(`${BASE_URL}/complaints`, {
      method: 'POST',
      headers: getHeaders(isFormData, CITIZEN_TOKEN_KEY),
      body: isFormData ? payload : JSON.stringify(payload)
    });
    return res.data;
  },

  // ==========================================
  // CITIZEN AUTH (Akun Warga Pelapor)
  // ==========================================
  sendRegisterOtp: async (payload) => {
    const res = await request(`${BASE_URL}/auth/register/send-otp`, {
      method: 'POST',
      headers: getHeaders(false, CITIZEN_TOKEN_KEY),
      body: JSON.stringify(payload)
    });
    return res;
  },

  registerCitizen: async (payload) => {
    const res = await request(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: getHeaders(false, CITIZEN_TOKEN_KEY),
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  loginCitizen: async (payload) => {
    const res = await request(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: getHeaders(false, CITIZEN_TOKEN_KEY),
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  logoutCitizen: async () => {
    const res = await request(`${BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: getHeaders(false, CITIZEN_TOKEN_KEY)
    });
    return res;
  },

  // ==========================================
  // ADMIN DASHBOARD & METRICS
  // ==========================================
  getAdminMetrics: async () => {
    const res = await request(`${BASE_URL}/admin/dashboard/metrics`, {
      headers: getHeaders()
    });
    return res.data;
  },

  getAdminComplaints: async (params = {}, reqOptions = {}) => {
    const q = new URLSearchParams(params).toString();
    const res = await request(`${BASE_URL}/admin/complaints${q ? `?${q}` : ''}`, {
      headers: getHeaders(),
      ...reqOptions
    });
    return res.data?.data || res.data || [];
  },

  getAdminComplaint: async (ticketCode) => {
    const res = await request(`${BASE_URL}/admin/complaints/${ticketCode}`, {
      headers: getHeaders()
    });
    return res.data;
  },

  verifyComplaint: async (ticketCode, payload) => {
    const res = await request(`${BASE_URL}/admin/complaints/${ticketCode}/verify`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  updateComplaintStatus: async (ticketCode, payload) => {
    const res = await request(`${BASE_URL}/admin/complaints/${ticketCode}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  updateComplaintProgress: async (ticketCode, payload) => {
    const res = await request(`${BASE_URL}/admin/complaints/${ticketCode}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({
        status: payload.status,
        notes: payload.notes || payload.status_label,
        after_image: payload.proof_image || null
      })
    });
    return res.data;
  },

  // ==========================================
  // OPD / PETUGAS LAPANGAN
  // ==========================================
  getOfficerAssignments: async (params = {}) => {
    const q = new URLSearchParams({ per_page: 50, ...params }).toString();
    const res = await request(`${BASE_URL}/officer/assignments?${q}`, {
      headers: getHeaders()
    });
    return res.data?.data || res.data || [];
  },

  submitOfficerProgress: async (ticketCode, formData) => {
    const res = await request(`${BASE_URL}/officer/complaints/${ticketCode}/progress`, {
      method: 'POST',
      headers: getHeaders(true),
      body: formData
    });
    return res.data;
  },

  deleteComplaint: async (ticketCode) => {
    const res = await request(`${BASE_URL}/admin/complaints/${ticketCode}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res;
  },

  // ==========================================
  // MASTER DATA DINAS (DEPARTMENTS) CRUD
  // ==========================================
  getAdminDepartments: async (params = {}) => {
    const q = new URLSearchParams(params).toString();
    const res = await request(`${BASE_URL}/admin/departments${q ? `?${q}` : ''}`, {
      headers: getHeaders()
    });
    return res.data?.data || res.data || [];
  },

  createAdminDepartment: async (data) => {
    const res = await request(`${BASE_URL}/admin/departments`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  updateAdminDepartment: async (id, data) => {
    const res = await request(`${BASE_URL}/admin/departments/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  deleteAdminDepartment: async (id) => {
    const res = await request(`${BASE_URL}/admin/departments/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res;
  },

  // ==========================================
  // MASTER DATA KATEGORI (CATEGORIES) CRUD
  // ==========================================
  getAdminCategories: async (params = {}) => {
    const q = new URLSearchParams(params).toString();
    const res = await request(`${BASE_URL}/admin/categories${q ? `?${q}` : ''}`, {
      headers: getHeaders()
    });
    return res.data?.data || res.data || [];
  },

  createAdminCategory: async (data) => {
    const res = await request(`${BASE_URL}/admin/categories`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  updateAdminCategory: async (id, data) => {
    const res = await request(`${BASE_URL}/admin/categories/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  deleteAdminCategory: async (id) => {
    const res = await request(`${BASE_URL}/admin/categories/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res;
  },

  // ==========================================
  // MASTER DATA PENGGUNA (USERS) CRUD
  // ==========================================
  getAdminUsers: async (params = {}) => {
    const q = new URLSearchParams(params).toString();
    const res = await request(`${BASE_URL}/admin/users${q ? `?${q}` : ''}`, {
      headers: getHeaders()
    });
    return res.data?.data || res.data || [];
  },

  createAdminUser: async (data) => {
    const res = await request(`${BASE_URL}/admin/users`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  updateAdminUser: async (id, data) => {
    const res = await request(`${BASE_URL}/admin/users/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  deleteAdminUser: async (id) => {
    const res = await request(`${BASE_URL}/admin/users/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res;
  },

  // ==========================================
  // MASTER DATA SEBARAN WILAYAH (KLUSTER, KECAMATAN, DESA/KELURAHAN)
  // ==========================================
  getAdminRegionSummary: async () => {
    const res = await request(`${BASE_URL}/admin/regions/summary`, {
      headers: getHeaders()
    });
    return res.data;
  },

  getAdminRegionsMaster: async (params = {}) => {
    const q = new URLSearchParams(params).toString();
    const res = await request(`${BASE_URL}/admin/districts${q ? `?${q}` : ''}`, {
      headers: getHeaders()
    });
    return res.data?.data || res.data || [];
  },

  // Tab 1: Kluster Wilayah
  getAdminRegionClusters: async (params = {}) => {
    const q = new URLSearchParams(params).toString();
    const res = await request(`${BASE_URL}/admin/region-clusters${q ? `?${q}` : ''}`, {
      headers: getHeaders()
    });
    return res.data?.data || res.data || [];
  },

  createAdminRegionCluster: async (data) => {
    const res = await request(`${BASE_URL}/admin/region-clusters`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  updateAdminRegionCluster: async (id, data) => {
    const res = await request(`${BASE_URL}/admin/region-clusters/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  deleteAdminRegionCluster: async (id) => {
    const res = await request(`${BASE_URL}/admin/region-clusters/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res;
  },

  // Tab 2: Kecamatan
  getAdminDistricts: async (params = {}) => {
    const q = new URLSearchParams(params).toString();
    const res = await request(`${BASE_URL}/admin/districts${q ? `?${q}` : ''}`, {
      headers: getHeaders()
    });
    return res.data?.data || res.data || [];
  },

  createAdminDistrict: async (data) => {
    const res = await request(`${BASE_URL}/admin/districts`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  updateAdminDistrict: async (id, data) => {
    const res = await request(`${BASE_URL}/admin/districts/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  deleteAdminDistrict: async (id) => {
    const res = await request(`${BASE_URL}/admin/districts/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res;
  },

  // Tab 3: Desa / Kelurahan
  getAdminVillages: async (params = {}) => {
    const q = new URLSearchParams(params).toString();
    const res = await request(`${BASE_URL}/admin/villages${q ? `?${q}` : ''}`, {
      headers: getHeaders()
    });
    return res.data?.data || res.data || [];
  },

  createAdminVillage: async (data) => {
    const res = await request(`${BASE_URL}/admin/villages`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  updateAdminVillage: async (id, data) => {
    const res = await request(`${BASE_URL}/admin/villages/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.data;
  },

  deleteAdminVillage: async (id) => {
    const res = await request(`${BASE_URL}/admin/villages/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res;
  },

  // ==========================================
  // ANALYTICS ENDPOINTS (OVERVIEW, CSAT, TRENDS, REGIONS, OPD)
  // ==========================================
  getAdminOverview: async (params = {}, reqOptions = {}) => {
    const q = new URLSearchParams(params).toString();
    const res = await request(`${BASE_URL}/admin/analytics/overview${q ? `?${q}` : ''}`, {
      headers: getHeaders(),
      ...reqOptions
    });
    return res.data;
  },

  getAdminCSAT: async () => {
    const res = await request(`${BASE_URL}/admin/analytics/csat`, {
      headers: getHeaders()
    });
    return res.data;
  },

  getAdminTrends: async (period = 'monthly') => {
    const query = period ? `?period=${encodeURIComponent(period)}` : '';
    const res = await request(`${BASE_URL}/admin/analytics/trends${query}`, {
      headers: getHeaders()
    });
    return res.data;
  },

  sendSlaWarning: async (ticketCode) => {
    const res = await request(`${BASE_URL}/admin/complaints/${encodeURIComponent(ticketCode)}/sla-warning`, {
      method: 'POST',
      headers: getHeaders()
    });
    return res;
  },

  getAdminClassifications: async () => {
    const res = await request(`${BASE_URL}/admin/complaint-classifications`, {
      headers: getHeaders()
    });
    return res.data;
  },

  createAdminClassification: async (payload) => {
    const res = await request(`${BASE_URL}/admin/complaint-classifications`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  updateAdminClassification: async (id, payload) => {
    const res = await request(`${BASE_URL}/admin/complaint-classifications/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  deleteAdminClassification: async (id) => {
    return request(`${BASE_URL}/admin/complaint-classifications/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
  },

  getAdminUrgencyLevels: async () => {
    const res = await request(`${BASE_URL}/admin/urgency-levels`, {
      headers: getHeaders()
    });
    return res.data;
  },

  createAdminUrgencyLevel: async (payload) => {
    const res = await request(`${BASE_URL}/admin/urgency-levels`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  updateAdminUrgencyLevel: async (id, payload) => {
    const res = await request(`${BASE_URL}/admin/urgency-levels/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  deleteAdminUrgencyLevel: async (id) => {
    return request(`${BASE_URL}/admin/urgency-levels/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
  },

  getAdminRejectionReasons: async () => {
    const res = await request(`${BASE_URL}/admin/rejection-reasons`, {
      headers: getHeaders()
    });
    return res.data;
  },

  createAdminRejectionReason: async (payload) => {
    const res = await request(`${BASE_URL}/admin/rejection-reasons`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  updateAdminRejectionReason: async (id, payload) => {
    const res = await request(`${BASE_URL}/admin/rejection-reasons/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  deleteAdminRejectionReason: async (id) => {
    return request(`${BASE_URL}/admin/rejection-reasons/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
  },

  getAdminSystemSettings: async () => {
    const res = await request(`${BASE_URL}/admin/system-settings`, {
      headers: getHeaders()
    });
    return res.data;
  },

  getAdminRegions: async () => {
    const res = await request(`${BASE_URL}/admin/analytics/regions`, {
      headers: getHeaders()
    });
    return res.data;
  },

  getAdminOPD: async () => {
    const res = await request(`${BASE_URL}/admin/analytics/opd`, {
      headers: getHeaders()
    });
    return res.data;
  },

  // ==========================================
  // ADMIN NOTIFICATIONS API
  // ==========================================
  getAdminNotifications: async (params = {}, reqOptions = {}) => {
    const q = new URLSearchParams(params).toString();
    const res = await request(`${BASE_URL}/admin/notifications${q ? `?${q}` : ''}`, {
      headers: getHeaders(),
      ...reqOptions
    });
    return res;
  },

  markAdminNotificationRead: async (id) => {
    const res = await request(`${BASE_URL}/admin/notifications/${id}/read`, {
      method: 'PATCH',
      headers: getHeaders()
    });
    return res;
  },

  toggleAdminNotificationRead: async (id) => {
    const res = await request(`${BASE_URL}/admin/notifications/${id}/toggle`, {
      method: 'PATCH',
      headers: getHeaders()
    });
    return res;
  },

  markAllAdminNotificationsRead: async () => {
    const res = await request(`${BASE_URL}/admin/notifications/mark-all-read`, {
      method: 'POST',
      headers: getHeaders()
    });
    return res;
  },

  deleteAdminNotification: async (id) => {
    const res = await request(`${BASE_URL}/admin/notifications/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res;
  },

  clearAllAdminNotifications: async () => {
    const res = await request(`${BASE_URL}/admin/notifications`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res;
  }
};

export default api;

