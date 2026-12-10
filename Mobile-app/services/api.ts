import { Platform } from 'react-native';
import type { AppSession, ProfileUser } from '../types/types';

const VERCEL_API_URL = 'https://red-flag-graduation-project.vercel.app/api';
export const USE_LOCAL_SCAN_API = __DEV__ && Platform.OS === 'web';
export const API_URL = USE_LOCAL_SCAN_API
  ? VERCEL_API_URL
  : process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') || VERCEL_API_URL;
const LOCAL_API_URL = 'http://127.0.0.1:7000/api';
const SCAN_API_URL = USE_LOCAL_SCAN_API ? LOCAL_API_URL : API_URL;

const REQUEST_TIMEOUT_MS = 30000;
const LOCAL_AUTH_TIMEOUT_MS = 5000;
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
  baseUrl?: string;
  method?: 'GET' | 'POST' | 'PUT';
  token?: string;
  body?: unknown;
  timeoutMs?: number;
  signal?: AbortSignal;
}

const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const { baseUrl = API_URL, method = 'GET', token, body, timeoutMs = REQUEST_TIMEOUT_MS, signal } = options;
  const url = `${baseUrl}${path}`;
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort);
  const timer = setTimeout(abort, timeoutMs);

  let response: Response;
  let payload: any = null;
  try {
    response = await fetch(url, {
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
    console.log('FETCH_FAIL', url, e?.name, e?.message);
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
    baseUrl: SCAN_API_URL,
    method: 'POST',
    token,
    body: message ? { text: input } : { url: input },
    timeoutMs: 40000,
  });
  return response?.result;
};

export const getScanHistory = async (token: string, signal: AbortSignal) => {
  const response = await request<{ history: ApiScanHistoryEntry[] }>('/history', {
    baseUrl: SCAN_API_URL,
    token,
    signal,
  });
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

interface AuthResponse {
  data: { token: string };
}

const loginAt = (email: string, password: string, baseUrl: string, timeoutMs?: number) =>
  request<AuthResponse>('/auth/login', {
    baseUrl,
    method: 'POST',
    body: { email: email.trim().toLowerCase(), password },
    timeoutMs,
  });

const registerAt = (
  name: string,
  email: string,
  password: string,
  { phone, baseUrl, timeoutMs }: { phone?: string; baseUrl?: string; timeoutMs?: number } = {},
) => request<AuthResponse>('/auth/register', {
  baseUrl,
  method: 'POST',
  body: {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    ...(phone && phone.trim() ? { phone: phone.trim() } : {}),
  },
  timeoutMs,
});

async function localScanToken(user: ProfileUser, password: string): Promise<string> {
  try {
    const login = await loginAt(user.email, password, LOCAL_API_URL, LOCAL_AUTH_TIMEOUT_MS);
    return login.data.token;
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
  }

  try {
    const registration = await registerAt(user.name, user.email, password, {
      baseUrl: LOCAL_API_URL,
      timeoutMs: LOCAL_AUTH_TIMEOUT_MS,
    });
    return registration.data.token;
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 409) throw error;
    // Another tab may have created the local account after the first login attempt.
    const login = await loginAt(user.email, password, LOCAL_API_URL, LOCAL_AUTH_TIMEOUT_MS);
    return login.data.token;
  }
}

export const signIn = async (email: string, password: string): Promise<{ user: ProfileUser; session: AppSession }> => {
  const login = await loginAt(email, password, API_URL);
  const accountToken = login.data.token;
  const user = toProfileUser(await getMe(accountToken));
  if (!USE_LOCAL_SCAN_API) return { user, session: { accountToken, scanToken: accountToken } };

  try {
    const scanToken = await localScanToken(user, password);
    return { user, session: { accountToken, scanToken } };
  } catch (error) {
    let scanError = `Could not sign in to local Express. ${getErrorMessage(error)}`;
    if (error instanceof ApiError && error.status === 0) {
      scanError = 'Start local Express on port 7000, then sign out and log in again to enable scans and history.';
    } else if (error instanceof ApiError && error.status === 401) {
      scanError = 'The local scan account rejected these credentials. It needs the same email and password as your Vercel account.';
    }
    return { user, session: { accountToken, scanToken: null, scanError } };
  }
};


export const register = async (
  name: string,
  email: string,
  password: string,
  phone?: string
): Promise<void> => {
  await registerAt(name, email, password, { phone });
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
