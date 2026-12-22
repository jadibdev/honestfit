'use client';

import { FormEvent, useState } from 'react';
import { getClientBillingMode } from '@/lib/billing-mode';
import { KeyRound, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ClientAiSettings,
  aiRequestHeaders,
  clearAiSettings,
  loadAiSettings,
  maskKey,
  saveAiSettings,
} from '@/lib/ai/client-settings';

type Status = { type: 'success' | 'error'; text: string } | null;

export function ApiKeySettings() {
  // Rendered only on the client (the settings page shows a spinner until the
  // user has loaded), so reading browser storage in the initializer is safe.
  const [settings, setSettings] = useState<ClientAiSettings>(() => loadAiSettings());
  const [savedKey, setSavedKey] = useState(() => settings.apiKey);
  const [showAdvanced, setShowAdvanced] = useState(() => Boolean(settings.baseUrl || settings.model));
  const [isTesting, setIsTesting] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  const update = (patch: Partial<ClientAiSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    setStatus(null);
  };

  const testKey = async (candidate: ClientAiSettings) => {
    const res = await fetch('/api/ai/validate-key', {
      method: 'POST',
      headers: aiRequestHeaders(candidate),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body?.error || `Key check failed (${res.status})`);
    return body as { modelCount: number };
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settings.apiKey.trim()) {
      setStatus({ type: 'error', text: 'Enter an API key first.' });
      return;
    }
    setIsTesting(true);
    setStatus(null);
    try {
      const result = await testKey(settings);
      saveAiSettings(settings);
      setSavedKey(settings.apiKey.trim());
      setStatus({
        type: 'success',
        text: `Key works (${result.modelCount} models available). Saved ${
          settings.remember ? 'on this device' : 'for this browser tab only'
        }.`,
      });
    } catch (error) {
      setStatus({ type: 'error', text: error instanceof Error ? error.message : 'Key check failed.' });
    } finally {
      setIsTesting(false);
    }
  };

  const handleClear = () => {
    clearAiSettings();
    setSettings({ apiKey: '', baseUrl: '', model: '', remember: false });
    setSavedKey('');
    setStatus({ type: 'success', text: 'Key removed from this browser.' });
  };

  return (
    <Card id="api-key" className="scroll-mt-20">
      <CardHeader>
        <CardTitle className="flex items-center">
          <KeyRound className="w-5 h-5 mr-2 text-slate-500" />
          Your AI API key
        </CardTitle>
        <CardDescription>
          {getClientBillingMode() === 'hybrid'
            ? 'Optional. With your own OpenAI key (or any OpenAI-compatible provider), generations don’t use your free runs or your pack.'
            : 'Generations run on your own OpenAI key (or any OpenAI-compatible provider).'}{' '}
          The key stays in this browser and is sent only with each request. We never store or log it.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="ai-key">API key</Label>
            <Input
              id="ai-key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder={savedKey ? `Saved: ${maskKey(savedKey)}` : 'sk-...'}
              value={settings.apiKey}
              onChange={(e) => update({ apiKey: e.target.value })}
            />
            <p className="text-xs text-slate-500">
              No key yet?{' '}
              <a
                href="https://platform.openai.com/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline"
              >
                Create one on OpenAI
              </a>
              . OpenAI bills you directly, usually a few cents or less per application. A ChatGPT
              subscription doesn&apos;t include API usage.
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={settings.remember}
              onChange={(e) => update({ remember: e.target.checked })}
            />
            Remember on this device
            <span className="text-xs text-slate-400">(otherwise cleared when you close the tab)</span>
          </label>

          <button
            type="button"
            className="text-sm text-slate-500 underline"
            onClick={() => setShowAdvanced((v) => !v)}
          >
            {showAdvanced ? 'Hide' : 'Show'} advanced: other providers and models
          </button>

          {showAdvanced && (
            <div className="grid gap-4 rounded-md border border-slate-200 p-4">
              <div className="grid gap-2">
                <Label htmlFor="ai-base-url">OpenAI-compatible base URL (optional)</Label>
                <Input
                  id="ai-base-url"
                  placeholder="https://openrouter.ai/api/v1"
                  value={settings.baseUrl}
                  onChange={(e) => update({ baseUrl: e.target.value })}
                />
                <p className="text-xs text-slate-400">
                  Leave empty for OpenAI. Works with OpenRouter, Groq and other compatible APIs.
                </p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ai-model">Model (optional)</Label>
                <Input
                  id="ai-model"
                  placeholder="gpt-6-luna"
                  value={settings.model}
                  onChange={(e) => update({ model: e.target.value })}
                />
                <p className="text-xs text-slate-400">
                  The model must support JSON output. Defaults to gpt-6-luna.
                </p>
              </div>
            </div>
          )}

          {status && (
            <div
              className={`p-3 rounded-md text-sm flex items-center ${
                status.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              }`}
            >
              {status.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 mr-2" />
              ) : (
                <AlertCircle className="w-4 h-4 mr-2" />
              )}
              {status.text}
            </div>
          )}

          <div className="flex gap-2">
            <Button type="submit" disabled={isTesting}>
              {isTesting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Test and save
            </Button>
            {savedKey && (
              <Button type="button" variant="outline" onClick={handleClear}>
                Remove key
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
