/** Product identity and public links, in one place. */
export const SITE = {
  name: 'Honestfit',
  tagline: 'Tailor your resume to each job, honestly.',
  description:
    'Open-source resume and cover-letter tailoring. Bring your own OpenAI key; Honestfit rewrites your real experience for each job and flags claims it added that your resume doesn’t back up.',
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
