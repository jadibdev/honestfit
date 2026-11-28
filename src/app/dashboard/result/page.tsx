'use client';

import dynamic from 'next/dynamic';

// The result lives in sessionStorage only, so render it on the client.
const UnsavedResultView = dynamic(() => import('@/components/UnsavedResultView'), { ssr: false });

export default function UnsavedResultPage() {
  return <UnsavedResultView />;
}
