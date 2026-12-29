export type TaskPriority = 'high' | 'medium' | 'low';

export interface User {
  id: number | string;
  email: string;
  name?: string;
  full_name?: string;
  username?: string;
}

export interface Category {
  id: number | string;
  name: string;
  color?: string;
  description?: string;
}

export interface Task {
  id: number | string;
  title: string;
  description?: string;
  priority: TaskPriority;
  due_date?: string | null;
  is_completed: boolean;
  completed_at?: string | null;
  category_id?: number | string | null;
  category_name?: string | null;
  created_at?: string;
}

export interface Progress {
  total: number;
  completed: number;
  percent: number;
  [key: string]: unknown;
}

export interface PlannerDay {
  date: string;
  tasks: Task[];
}

/** Tolerant normalizer — the backend field names are not fully documented. */
export function asTask(raw: any): Task {
  return {
    id: raw.id,
    title: raw.title ?? raw.name ?? 'Untitled',
    description: raw.description ?? '',
    priority: normalizePriority(raw.priority),
    due_date: raw.due_date ?? raw.deadline ?? raw.dueDate ?? raw.due ?? null,
    is_completed: Boolean(raw.is_completed ?? raw.completed ?? raw.is_done ?? raw.done),
    completed_at: raw.completed_at ?? raw.completedAt ?? null,
    category_id: raw.category_id ?? raw.categoryId ?? raw.category?.id ?? null,
    category_name: raw.category_name ?? raw.categoryName ?? raw.category?.name ?? null,
    created_at: raw.created_at ?? raw.createdAt,
  };
}

export function asCategory(raw: any): Category {
  return {
    id: raw.id,
    name: raw.name ?? raw.title ?? 'Category',
    color: raw.color ?? undefined,
    description: raw.description ?? undefined,
  };
}

export function asUser(raw: any): User {
  return {
    id: raw.id ?? raw.user_id ?? '',
    email: raw.email ?? '',
    name: raw.name ?? raw.full_name ?? raw.fullName ?? raw.username ?? raw.email ?? 'USER',
    full_name: raw.full_name ?? raw.fullName,
    username: raw.username,
  };
}

export function normalizePriority(p: any): TaskPriority {
  const v = String(p ?? '').toLowerCase();
  if (v === 'high' || v === 'medium' || v === 'low') return v;
  return 'medium';
}

/** Parse an API date/datetime. Date-only strings (YYYY-MM-DD) are treated as local time. */
export function parseApiDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return isNaN(d.getTime()) ? null : d;
}

/** Extract a list of tasks from any common response shape. */
export function extractTasks(payload: any): Task[] {
  const list = Array.isArray(payload)
    ? payload
    : payload?.tasks ?? payload?.items ?? payload?.results ?? payload?.data ?? [];
  return (Array.isArray(list) ? list : []).map(asTask);
}

export function extractCategories(payload: any): Category[] {
  const list = Array.isArray(payload)
    ? payload
    : payload?.categories ?? payload?.items ?? payload?.results ?? payload?.data ?? [];
  return (Array.isArray(list) ? list : []).map(asCategory);
}

export function extractProgress(payload: any): Progress {
  if (typeof payload === 'number') return { total: 0, completed: 0, percent: payload };
  const p = payload ?? {};
  const total = Number(p.total ?? p.total_tasks ?? p.totalTasks ?? 0);
  const completed = Number(p.completed ?? p.completed_tasks ?? p.completedTasks ?? p.done ?? 0);
  const percent = Number(p.percent ?? p.progress ?? p.percentage ?? (total ? Math.round((completed / total) * 100) : 0));
  return { ...p, total, completed, percent };
}
