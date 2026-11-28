import { beforeEach, describe, expect, it } from 'vitest';
import { aiRequestHeaders, clearAiSettings, loadAiSettings, maskKey, saveAiSettings } from './client-settings';
import { AI_BASE_URL_HEADER, AI_KEY_HEADER, AI_MODEL_HEADER } from './constants';

const KEY = 'sk-test-0123456789abcdefghijklmnop';

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('client AI settings storage', () => {
  it('uses sessionStorage unless "remember" is on', () => {
    saveAiSettings({ apiKey: KEY, baseUrl: '', model: '', remember: false });
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(1);
    expect(loadAiSettings()).toMatchObject({ apiKey: KEY, remember: false });
  });

  it('uses localStorage when "remember" is on and clears the other store', () => {
    saveAiSettings({ apiKey: KEY, baseUrl: '', model: '', remember: false });
    saveAiSettings({ apiKey: KEY, baseUrl: '', model: '', remember: true });
    expect(window.sessionStorage.length).toBe(0);
    expect(loadAiSettings()).toMatchObject({ apiKey: KEY, remember: true });
  });

  it('clears everything', () => {
    saveAiSettings({ apiKey: KEY, baseUrl: '', model: '', remember: true });
    clearAiSettings();
    expect(loadAiSettings().apiKey).toBe('');
  });

  it('builds request headers only when a key is set', () => {
    expect(aiRequestHeaders({ apiKey: '', baseUrl: 'https://x', model: 'm', remember: false })).toEqual({});
    expect(
      aiRequestHeaders({ apiKey: ` ${KEY} `, baseUrl: 'https://openrouter.ai/api/v1', model: 'gpt-4o', remember: false })
    ).toEqual({
      [AI_KEY_HEADER]: KEY,
      [AI_BASE_URL_HEADER]: 'https://openrouter.ai/api/v1',
      [AI_MODEL_HEADER]: 'gpt-4o',
    });
  });

  it('masks keys for display', () => {
    expect(maskKey(KEY)).toBe('sk-…mnop');
    expect(maskKey('short')).toBe('••••');
  });
});
