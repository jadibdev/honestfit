/** Product identity and public links, in one place. */
export const SITE = {
  name: 'Honestfit',
  tagline: 'Tailor your resume to every job in 60 seconds',
  description:
    'Upload your resume and paste any job description. Honestfit tailors your real experience, drafts a matching cover letter, and shows every edit side by side — without inventing experience or paying a subscription.',
  /** The public demo. Self-hosters set NEXT_PUBLIC_SITE_URL instead. */
  demoUrl: 'https://honestfit.vercel.app',
  repoUrl: 'https://github.com/jadibdev/honestfit',
  issuesUrl: 'https://github.com/jadibdev/honestfit/issues',
  newIssueUrl: 'https://github.com/jadibdev/honestfit/issues/new',
  securityUrl: 'https://github.com/jadibdev/honestfit/security/advisories/new',
} as const;

/** Base URL for metadata (Open Graph, canonical links). */
export function getMetadataBaseUrl(): URL {
  return new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || SITE.demoUrl);
}
