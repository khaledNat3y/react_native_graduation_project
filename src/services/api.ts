import { TaskPriority } from '@/types';

export const BASE_URL = 'https://web-production-2f6b.up.railway.app';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

export function getAuthToken() {
  return authToken;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth && authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e: any) {
    throw new ApiError(0, e?.message ?? 'Network error — check your connection');
  }

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    if (res.status === 401 && auth) {
      onUnauthorized?.();
    }
    const message =
      (data && (data.message ?? data.detail ?? data.error)) ??
      `Request failed (${res.status})`;
    throw new ApiError(res.status, typeof message === 'string' ? message : JSON.stringify(message));
  }
  return data as T;
}

// ---------- Auth ----------
export const authApi = {
  register: (payload: { email: string; password: string }) =>
    request<any>('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload: { email: string; password: string }) =>
    request<any>('/auth/login', { method: 'POST', body: payload, auth: false }),
  me: () => request<any>('/auth/me'),
};

// ---------- Categories ----------
export const categoryApi = {
  list: () => request<any>('/categories/'),
  create: (payload: { name: string; color?: string; description?: string }) =>
    request<any>('/categories/', { method: 'POST', body: payload }),
  update: (id: string | number, payload: { name?: string; color?: string; description?: string }) =>
    request<any>(`/categories/${id}`, { method: 'PUT', body: payload }),
  remove: (id: string | number) => request<any>(`/categories/${id}`, { method: 'DELETE' }),
};

// ---------- Tasks ----------
export interface TaskPayload {
  title: string;
  description?: string;
  priority?: TaskPriority;
  due_date?: string | null;
  category_id?: string | number | null;
  is_completed?: boolean;
}

export const taskApi = {
  create: (payload: TaskPayload) => request<any>('/tasks/', { method: 'POST', body: payload }),
  list: () => request<any>('/tasks/'),
  get: (id: string | number) => request<any>(`/tasks/${id}`),
  update: (id: string | number, payload: Partial<TaskPayload>) =>
    request<any>(`/tasks/${id}`, { method: 'PUT', body: payload }),
  remove: (id: string | number) => request<any>(`/tasks/${id}`, { method: 'DELETE' }),
  complete: (id: string | number) => request<any>(`/tasks/${id}/complete`, { method: 'PATCH' }),
  undo: (id: string | number) => request<any>(`/tasks/${id}/undo`, { method: 'PATCH' }),
  completed: () => request<any>('/tasks/completed/'),
  active: () => request<any>('/tasks/active/'),
  today: () => request<any>('/tasks/today/'),
};

// ---------- Planner ----------
export const plannerApi = {
  daily: (date: string) => request<any>(`/planner/daily?date=${date}`),
  weekly: (startDate: string) => request<any>(`/planner/weekly?start_date=${startDate}`),
};

// ---------- Progress ----------
export const progressApi = {
  get: () => request<any>('/progress/progress'),
};
