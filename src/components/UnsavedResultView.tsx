'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CredibilityLayout } from '@/components/credibility/CredibilityLayout';
import { Button } from '@/components/ui/button';
import { GeneratedApplication } from '@/lib/types';
import { readUnsavedResult } from '@/lib/privacy';
import { getClientBillingMode } from '@/lib/billing-mode';

/**
 * Shows a result that was generated with "Save history" turned off. It exists
 * only in this browser tab (sessionStorage); nothing was stored on the server.
 * Client-only: loaded with ssr:false so reading sessionStorage at init is safe.
 */
export default function UnsavedResultView() {
  const [application] = useState(() => readUnsavedResult<GeneratedApplication>());

  if (!application) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50 p-8 text-center">
        <p className="text-slate-600">
          This result was not saved, and it is no longer available in this tab.
        </p>
        <Link href="/dashboard">
          <Button>Back to dashboard</Button>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-sm text-amber-800">
        Not saved: history is off. Download your documents before closing this tab.
      </div>
      <CredibilityLayout
        application={application}
        applicationId="unsaved"
        isPaidUser={getClientBillingMode() !== 'credits'}
      />
    </div>
  );
}
