'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { loadSaveHistoryPref, setSaveHistoryPref } from '@/lib/privacy';
import { getClientBillingMode } from '@/lib/billing-mode';
import { clearAiSettings } from '@/lib/ai/client-settings';

type Scope = 'history' | 'account';

export function PrivacySettings() {
  const router = useRouter();
  // Rendered only after the settings page has loaded on the client.
  const [saveHistory, setSaveHistory] = useState(() => loadSaveHistoryPref());
  const [busy, setBusy] = useState<Scope | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const toggleSaveHistory = (value: boolean) => {
    setSaveHistory(value);
    setSaveHistoryPref(value);
    setMessage({
      type: 'success',
      text: value
        ? 'New results will be saved to your history.'
        : 'New results will not be stored. Download them before closing the tab.',
    });
  };

  const deleteData = async (scope: Scope) => {
    const confirmText =
      scope === 'account'
        ? getClientBillingMode() === 'byok'
          ? 'Delete your account and all saved data? This cannot be undone.'
          : 'Delete your account, all saved data and any applications you have left? This cannot be undone. If you want a refund, ask for it first.'
        : 'Delete all saved applications (job descriptions, resumes and generated documents)? This cannot be undone.';
    if (!window.confirm(confirmText)) return;

    setBusy(scope);
    setMessage(null);
    try {
      const res = await fetch('/api/account/delete-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || `Request failed (${res.status})`);

      if (scope === 'account') {
        clearAiSettings();
        router.push('/');
        return;
      }
      setMessage({ type: 'success', text: 'Your saved applications were deleted.' });
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Delete failed.' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card id="privacy">
      <CardHeader>
        <CardTitle className="flex items-center">
          <ShieldCheck className="w-5 h-5 mr-2 text-slate-500" />
          Privacy and your data
        </CardTitle>
        <CardDescription>
          Saved applications contain the job description, your resume text and the generated documents.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <label className="flex items-start gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            className="mt-1"
            checked={saveHistory}
            onChange={(e) => toggleSaveHistory(e.target.checked)}
          />
          <span>
            <span className="font-medium">Save history</span>
            <span className="block text-xs text-slate-500">
              When off, results are shown once and never stored in this site&apos;s database. This setting is kept in this browser.
            </span>
          </span>
        </label>

        {message && (
          <div
            className={`p-3 rounded-md text-sm ${
              message.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={() => deleteData('history')} disabled={busy !== null}>
            {busy === 'history' ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
            Delete saved applications
          </Button>
          <Button
            variant="outline"
            className="border-red-200 text-red-700 hover:bg-red-50"
            onClick={() => deleteData('account')}
            disabled={busy !== null}
          >
            {busy === 'account' ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
            Delete my account and data
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
