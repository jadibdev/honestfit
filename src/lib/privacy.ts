// "Don't save history": when on, /api/create returns the result without
// storing the job description, the resume text or the generated documents.
// The preference lives in this browser and is sent with each request as a header.

export const SAVE_HISTORY_HEADER = 'x-save-history';
const PREF_KEY = 'honestfit.privacy.v1';
const UNSAVED_RESULT_KEY = 'honestfit.unsaved-result.v1';

/** Server: read the preference from request headers. Saving is the default. */
export function shouldSaveHistory(headers: Pick<Headers, 'get'>): boolean {
  return headers.get(SAVE_HISTORY_HEADER)?.trim().toLowerCase() !== 'false';
}

export function loadSaveHistoryPref(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    if (!raw) return true;
    return (JSON.parse(raw) as { saveHistory?: unknown }).saveHistory !== false;
  } catch {
    return true;
  }
}

export function setSaveHistoryPref(saveHistory: boolean): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(PREF_KEY, JSON.stringify({ saveHistory }));
}

export function privacyRequestHeaders(saveHistory: boolean = loadSaveHistoryPref()): Record<string, string> {
  return saveHistory ? {} : { [SAVE_HISTORY_HEADER]: 'false' };
}

/** An unsaved result is kept only in this tab (sessionStorage) so it can be viewed. */
export function stashUnsavedResult(result: unknown): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(UNSAVED_RESULT_KEY, JSON.stringify(result));
}

export function readUnsavedResult<T>(): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(UNSAVED_RESULT_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function clearUnsavedResult(): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(UNSAVED_RESULT_KEY);
}
