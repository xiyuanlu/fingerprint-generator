import type { AssetCategory, NotebookItem, UserSettings } from '../context/AppTypes';
import { STORAGE_KEYS } from './keys';

function safeParse<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export function loadNotebookItems(): NotebookItem[] {
  if (typeof window === 'undefined') return [];
  const raw = window.localStorage.getItem(STORAGE_KEYS.NOTEBOOK_ITEMS);
  const parsed = safeParse<NotebookItem[]>(raw);
  return parsed ?? [];
}

export function saveNotebookItems(items: NotebookItem[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    STORAGE_KEYS.NOTEBOOK_ITEMS,
    JSON.stringify(items),
  );
}

export function loadCustomCategories(): AssetCategory[] {
  if (typeof window === 'undefined') return [];
  const raw = window.localStorage.getItem(STORAGE_KEYS.CUSTOM_CATEGORIES);
  const parsed = safeParse<AssetCategory[]>(raw);
  return parsed ?? [];
}

export function saveCustomCategories(categories: AssetCategory[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    STORAGE_KEYS.CUSTOM_CATEGORIES,
    JSON.stringify(categories),
  );
}

export function loadUserSettings(): UserSettings {
  if (typeof window === 'undefined') return {};
  const raw = window.localStorage.getItem(STORAGE_KEYS.USER_SETTINGS);
  const parsed = safeParse<UserSettings>(raw);
  return parsed ?? {};
}

export function saveUserSettings(settings: UserSettings): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    STORAGE_KEYS.USER_SETTINGS,
    JSON.stringify(settings),
  );
}

