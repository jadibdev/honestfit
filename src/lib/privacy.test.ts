import { beforeEach, describe, expect, it } from 'vitest';
import {
  SAVE_HISTORY_HEADER,
  clearUnsavedResult,
  loadSaveHistoryPref,
  privacyRequestHeaders,
  readUnsavedResult,
  setSaveHistoryPref,
  shouldSaveHistory,
  stashUnsavedResult,
} from './privacy';

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('save-history preference', () => {
  it('defaults to saving', () => {
    expect(loadSaveHistoryPref()).toBe(true);
    expect(privacyRequestHeaders()).toEqual({});
  });

  it('sends the opt-out header when history is off', () => {
    setSaveHistoryPref(false);
    expect(loadSaveHistoryPref()).toBe(false);
    expect(privacyRequestHeaders()).toEqual({ [SAVE_HISTORY_HEADER]: 'false' });
  });

  it('treats corrupt storage as the default', () => {
    window.localStorage.setItem('honestfit.privacy.v1', '{not json');
    expect(loadSaveHistoryPref()).toBe(true);
  });
});

describe('shouldSaveHistory (server)', () => {
  it('saves unless the header is exactly false', () => {
    expect(shouldSaveHistory(new Headers())).toBe(true);
    expect(shouldSaveHistory(new Headers({ [SAVE_HISTORY_HEADER]: 'true' }))).toBe(true);
    expect(shouldSaveHistory(new Headers({ [SAVE_HISTORY_HEADER]: ' FALSE ' }))).toBe(false);
  });
});

describe('unsaved result stash', () => {
  it('keeps the result in sessionStorage only', () => {
    stashUnsavedResult({ jobTitle: 'Engineer' });
    expect(window.localStorage.length).toBe(0);
    expect(readUnsavedResult<{ jobTitle: string }>()).toEqual({ jobTitle: 'Engineer' });
    clearUnsavedResult();
    expect(readUnsavedResult()).toBeNull();
  });
});
