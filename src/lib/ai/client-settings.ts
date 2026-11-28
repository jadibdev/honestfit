'use client';

import { AI_BASE_URL_HEADER, AI_KEY_HEADER, AI_MODEL_HEADER } from './constants';

// Browser-only storage for the user's AI settings. With "remember on this
// device" the settings go to localStorage; otherwise to sessionStorage, which
// the browser clears when the tab closes. Nothing here is sent to our database.

export interface ClientAiSettings {
  apiKey: string;
  baseUrl: string;
  model: string;
  remember: boolean;
}

const STORAGE_KEY = 'honestfit.ai-settings.v1';
export const AI_SETTINGS_CHANGED_EVENT = 'ai-settings-changed';

const EMPTY: ClientAiSettings = { apiKey: '', baseUrl: '', model: '', remember: false };

function storages(): Storage[] {
  if (typeof window === 'undefined') return [];
  return [window.localStorage, window.sessionStorage];
}

function parse(raw: string | null): Omit<ClientAiSettings, 'remember'> | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<ClientAiSettings>;
    return {
      apiKey: typeof value.apiKey === 'string' ? value.apiKey : '',
      baseUrl: typeof value.baseUrl === 'string' ? value.baseUrl : '',
      model: typeof value.model === 'string' ? value.model : '',
    };
  } catch {
    return null;
  }
}

export function loadAiSettings(): ClientAiSettings {
  if (typeof window === 'undefined') return EMPTY;
  const local = parse(window.localStorage.getItem(STORAGE_KEY));
  if (local) return { ...local, remember: true };
  const session = parse(window.sessionStorage.getItem(STORAGE_KEY));
  if (session) return { ...session, remember: false };
  return EMPTY;
}

export function saveAiSettings(settings: ClientAiSettings): void {
  if (typeof window === 'undefined') return;
  const payload = JSON.stringify({
    apiKey: settings.apiKey.trim(),
    baseUrl: settings.baseUrl.trim(),
    model: settings.model.trim(),
  });
  clearAiSettings({ silent: true });
  (settings.remember ? window.localStorage : window.sessionStorage).setItem(STORAGE_KEY, payload);
  window.dispatchEvent(new Event(AI_SETTINGS_CHANGED_EVENT));
}

export function clearAiSettings(options?: { silent?: boolean }): void {
  for (const storage of storages()) storage.removeItem(STORAGE_KEY);
  if (!options?.silent && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AI_SETTINGS_CHANGED_EVENT));
  }
}

export function hasAiKey(settings: ClientAiSettings = loadAiSettings()): boolean {
  return settings.apiKey.trim().length > 0;
}

/** Request headers carrying the user's AI settings. Empty when no key is set. */
export function aiRequestHeaders(settings: ClientAiSettings = loadAiSettings()): Record<string, string> {
  if (!hasAiKey(settings)) return {};
  const headers: Record<string, string> = { [AI_KEY_HEADER]: settings.apiKey.trim() };
  if (settings.baseUrl.trim()) headers[AI_BASE_URL_HEADER] = settings.baseUrl.trim();
  if (settings.model.trim()) headers[AI_MODEL_HEADER] = settings.model.trim();
  return headers;
}

/** Last 4 characters only, for display. */
export function maskKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '••••';
  return `${trimmed.slice(0, 3)}…${trimmed.slice(-4)}`;
}
