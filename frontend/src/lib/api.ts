/**
 * Centralized API client with JWT authentication.
 */

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api';

interface TokenPair {
  access: string;
  refresh: string;
}

// ─── Token Management ──────────────────────────────────

export function getTokens(): TokenPair | null {
  if (typeof window === 'undefined') return null;
  const access = localStorage.getItem('access_token');
  const refresh = localStorage.getItem('refresh_token');
  if (access && refresh) return { access, refresh };
  return null;
}

export function setTokens(tokens: TokenPair) {
  localStorage.setItem('access_token', tokens.access);
  localStorage.setItem('refresh_token', tokens.refresh);
}

export function clearTokens() {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
}

// ─── Fetch Wrapper ─────────────────────────────────────

async function refreshAccessToken(): Promise<string | null> {
  const tokens = getTokens();
  if (!tokens) return null;
  try {
    const res = await fetch(`${API_BASE}/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: tokens.refresh }),
    });
    if (!res.ok) { clearTokens(); return null; }
    const data = await res.json();
    setTokens({ access: data.access, refresh: tokens.refresh });
    return data.access;
  } catch { clearTokens(); return null; }
}

interface FetchOptions extends RequestInit {
  auth?: boolean;
}

export async function apiFetch<T = unknown>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<T> {
  const { auth = true, headers: customHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(customHeaders as Record<string, string>),
  };
  if (auth) {
    const tokens = getTokens();
    if (tokens) headers['Authorization'] = `Bearer ${tokens.access}`;
  }
  let res = await fetch(`${API_BASE}${endpoint}`, { headers, ...rest });
  if (res.status === 401 && auth) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      headers['Authorization'] = `Bearer ${newAccess}`;
      res = await fetch(`${API_BASE}${endpoint}`, { headers, ...rest });
    }
  }
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'An error occurred' }));
    throw { status: res.status, ...error };
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

/**
 * Fetch wrapper for multipart form data (file uploads).
 */
export async function apiFetchFormData<T = unknown>(
  endpoint: string,
  formData: FormData,
  method: string = 'POST'
): Promise<T> {
  const headers: Record<string, string> = {};
  const tokens = getTokens();
  if (tokens) headers['Authorization'] = `Bearer ${tokens.access}`;
  // Do NOT set Content-Type — browser will set it with boundary
  let res = await fetch(`${API_BASE}${endpoint}`, { method, headers, body: formData });
  if (res.status === 401) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      headers['Authorization'] = `Bearer ${newAccess}`;
      res = await fetch(`${API_BASE}${endpoint}`, { method, headers, body: formData });
    }
  }
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Upload failed' }));
    throw { status: res.status, ...error };
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// ─── Auth API ──────────────────────────────────────────

export interface LoginPayload { email: string; password: string; }

export interface RegisterPayload {
  email: string;
  full_name: string;
  password: string;
  confirm_password: string;
  role: 'renter' | 'owner';
  phone?: string;
}

export interface AuthResponse {
  user: {
    id: string | number; email: string; full_name: string; phone: string;
    role: 'renter' | 'owner' | 'admin';
    profile_picture_url: string | null;
    address: string; is_staff: boolean; created_at?: string; createdAt?: string;
  };
  tokens: TokenPair;
}

export const authAPI = {
  login: (data: LoginPayload) =>
    apiFetch<AuthResponse>('/auth/login/', { method: 'POST', body: JSON.stringify(data), auth: false }),
  register: (data: RegisterPayload) =>
    apiFetch<AuthResponse>('/auth/register/', { method: 'POST', body: JSON.stringify(data), auth: false }),
  getProfile: () =>
    apiFetch<AuthResponse['user']>('/auth/profile/'),
  updateProfile: (formData: FormData) =>
    apiFetchFormData<AuthResponse['user']>('/auth/profile/', formData, 'PUT'),
};

// ─── Cars API ──────────────────────────────────────────

export interface CarSearchParams {
  location?: string; car_type?: string; start_date?: string;
  end_date?: string; min_price?: string; max_price?: string; sort?: string;
}

export const carsAPI = {
  list: (params?: CarSearchParams) => {
    const query = params ? '?' + new URLSearchParams(
      Object.entries(params).filter(([, v]) => v) as [string, string][]
    ).toString() : '';
    return apiFetch<Car[]>(`/cars/${query}`, { auth: false });
  },
  detail: (id: string | number, params?: Pick<CarSearchParams, 'start_date' | 'end_date'>) => {
    const query = params ? '?' + new URLSearchParams(
      Object.entries(params).filter(([, v]) => v) as [string, string][]
    ).toString() : '';
    return apiFetch<Car>(`/cars/${id}/${query}`, { auth: false });
  },
  // Admin
  adminList: (approvalStatus?: string) => {
    const query = approvalStatus ? `?approval_status=${approvalStatus}` : '';
    return apiFetch<Car[]>(`/cars/admin/${query}`);
  },
  adminCreate: (data: Partial<Car>) =>
    apiFetch<Car>('/cars/admin/', { method: 'POST', body: JSON.stringify(data) }),
  adminUpdate: (id: string | number, data: Partial<Car>) =>
    apiFetch<Car>(`/cars/admin/${id}/`, { method: 'PUT', body: JSON.stringify(data) }),
  adminDelete: (id: string | number) =>
    apiFetch<void>(`/cars/admin/${id}/`, { method: 'DELETE' }),
  adminApprove: (id: string | number, action: 'approve' | 'reject') =>
    apiFetch<{ detail: string; approval_status: string }>(`/cars/admin/${id}/approve/`, {
      method: 'POST', body: JSON.stringify({ action }),
    }),
};

// ─── Owner Cars API ────────────────────────────────────

export const ownerCarsAPI = {
  list: () => apiFetch<Car[]>('/cars/owner/'),
  create: (data: Record<string, unknown>) =>
    apiFetch<Car>('/cars/owner/', { method: 'POST', body: JSON.stringify(data) }),
  detail: (id: string | number) => apiFetch<Car>(`/cars/owner/${id}/`),
  update: (id: string | number, data: Record<string, unknown>) =>
    apiFetch<Car>(`/cars/owner/${id}/`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string | number) => apiFetch<void>(`/cars/owner/${id}/`, { method: 'DELETE' }),
  uploadImages: (id: string | number, formData: FormData) =>
    apiFetchFormData<CarImage[]>(`/cars/owner/${id}/images/`, formData),
  deleteImage: (carId: string | number, imageId: string | number) =>
    apiFetch<void>(`/cars/owner/${carId}/images/${imageId}/`, { method: 'DELETE' }),
};

// ─── Bookings API ──────────────────────────────────────

export interface CreateBookingPayload { car_id: string | number; start_date: string; end_date: string; }

export const bookingsAPI = {
  list: (statusFilter?: string, scope?: 'owned') => {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (scope) params.set('scope', scope);
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiFetch<Booking[]>(`/bookings/${query}`);
  },
  detail: (bookingId: string) => apiFetch<Booking>(`/bookings/${bookingId}/`),
  create: (data: CreateBookingPayload) =>
    apiFetch<Booking>('/bookings/', { method: 'POST', body: JSON.stringify(data) }),
  cancel: (bookingId: string) =>
    apiFetch<{ detail: string; refund_amount: number; booking: Booking }>(
      `/bookings/${bookingId}/cancel/`, { method: 'POST' }
    ),
};

// ─── Payments API ──────────────────────────────────────

export interface ProcessPaymentPayload {
  booking_id: string; card_number: string; expiry: string;
  cvv: string; card_holder: string;
}

export const paymentsAPI = {
  process: (data: ProcessPaymentPayload) =>
    apiFetch<{ detail: string; payment: Payment; booking_id: string }>(
      '/payments/process/', { method: 'POST', body: JSON.stringify(data) }
    ),
  status: (bookingId: string) => apiFetch<Payment>(`/payments/status/${bookingId}/`),
};

// ─── AI API ────────────────────────────────────────────

export const aiAPI = {
  chat: (message: string, history?: { role: string; content: string }[]) =>
    apiFetch<{ response: string; role: string }>('/ai/chat/', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
      auth: false,
    }),
};

// ─── Admin Users API ───────────────────────────────────

export const adminUsersAPI = {
  list: (role?: string) => {
    const query = role ? `?role=${role}` : '';
    return apiFetch<AdminUser[]>(`/auth/admin/users/${query}`);
  },
  update: (id: string | number, data: Record<string, unknown>) =>
    apiFetch<AdminUser>(`/auth/admin/users/${id}/`, {
      method: 'PUT', body: JSON.stringify(data),
    }),
};

// ─── Type Imports ──────────────────────────────────────

import type { Car, CarImage, Booking, Payment, AdminUser } from '@/types';
