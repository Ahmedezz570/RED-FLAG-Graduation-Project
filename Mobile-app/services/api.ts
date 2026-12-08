import type { ProfileUser } from '../types/types';

export const API_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') ||
  'https://red-flag-graduation-project.vercel.app/api';

const REQUEST_TIMEOUT_MS = 30000;
const UPLOAD_TIMEOUT_MS = 60000;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}


export type ApiProfileImage =
  | string
  | { uri?: string; url?: string; secure_url?: string }
  | null;

export interface ApiUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  profileImage?: ApiProfileImage;
  role?: 'user' | 'admin';
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT';
  token?: string;
  body?: unknown;
  timeoutMs?: number;
  signal?: AbortSignal;
}

const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const { method = 'GET', token, body, timeoutMs = REQUEST_TIMEOUT_MS, signal } = options;
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort);
  const timer = setTimeout(abort, timeoutMs);

  let response: Response;
  let payload: any = null;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    payload = await response.json().catch(() => null);
  } catch (e: any) {
    console.log('FETCH_FAIL', `${API_URL}${path}`, e?.name, e?.message);
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }

  if (!response.ok) {
    console.log('API_ERROR', method, path, response.status, JSON.stringify(payload)?.slice(0, 300));
    throw new ApiError(
      payload?.message ?? `Something went wrong (code ${response.status}). Please try again.`,
      response.status
    );
  }

  return payload as T;
};

export const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';

export interface ApiScanHistoryEntry {
  _id: string;
  type: 'message' | 'url';
  input: string;
  source: string;
  notificationId?: string;
  result: unknown;
  createdAt: string;
}

export const scanInput = async (token: string, mode: 'message' | 'link', input: string) => {
  const message = mode === 'message';
  const response = await request<{ result?: unknown }>(message ? '/history/message' : '/history/url', {
    method: 'POST',
    token,
    body: message ? { text: input } : { url: input },
    timeoutMs: 40000,
  });
  return response?.result;
};

export const getScanHistory = async (token: string, signal: AbortSignal) => {
  const response = await request<{ history: ApiScanHistoryEntry[] }>('/history', { token, signal });
  if (!Array.isArray(response?.history)) throw new ApiError('Invalid scan history response.', 502);
  return response.history;
};


const normalizePhoto = (image: ApiProfileImage | undefined): string | null => {
  if (!image) return null;
  if (typeof image === 'string') return image;
  const candidate = image.uri ?? image.url ?? image.secure_url;
  return typeof candidate === 'string' && candidate ? candidate : null;
};

export const toProfileUser = (user: ApiUser): ProfileUser => {
  const photoUri = normalizePhoto(user.profileImage);
  return {
    name: user.name,
    email: user.email,
    phone: user.phone ?? '',
    photoUri,
  };
};

export const login = async (email: string, password: string): Promise<string> => {
  const result = await request<{ data: { token: string } }>('/auth/login', {
    method: 'POST',
    body: { email: email.trim().toLowerCase(), password },
  });
  return result.data.token;
};


export const register = async (
  name: string,
  email: string,
  password: string,
  phone?: string
): Promise<void> => {
  await request('/auth/register', {
    method: 'POST',
    body: {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      ...(phone && phone.trim() ? { phone: phone.trim() } : {}),
    },
  });
};

export const getMe = async (token: string): Promise<ApiUser> => {
  const result = await request<{ user: ApiUser }>('/users/me', { token });
  return result.user;
};


export const updateMe = async (
  token: string,
  changes: { name?: string; phone?: string }
): Promise<ApiUser> => {
  const result = await request<{ user: ApiUser }>('/users/me', {
    method: 'PUT',
    token,
    body: changes,
  });
  return result.user;
};


export const uploadProfileImage = async (token: string, imageUri: string): Promise<ApiUser> => {
  const formData = new FormData();
  const filename = imageUri.split('/').pop() ?? 'photo.jpg';
  const ext = /\.(\w+)$/.exec(filename)?.[1]?.toLowerCase() ?? 'jpg';

formData.append('image', {
    uri: imageUri,
    name: filename,
    type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
  } as any);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_URL}/users/me`, {
      method: 'PUT',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        
      },
      body: formData,
    });
  } catch (e: any) {
    console.log('UPLOAD_FAIL', e?.name, e?.message);
    throw new ApiError('Could not upload the image. Check your connection and try again.', 0);
  } finally {
    clearTimeout(timer);
  }

  const payload: any = await response.json().catch(() => null);

  if (!response.ok) {
    console.log('UPLOAD_ERROR', response.status, JSON.stringify(payload)?.slice(0, 300));
    throw new ApiError(
      payload?.message ?? `Upload failed (code ${response.status}). Please try again.`,
      response.status
    );
  }

  return payload.user;
};

export const changePassword = async (
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<void> => {
  await request('/users/change-password', {
    method: 'PUT',
    token,
    body: { currentPassword, newPassword },
  });
};
