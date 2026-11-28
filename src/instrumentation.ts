import { getIntegrationStatus } from '@/lib/integrations';

export async function register() {
    const status = getIntegrationStatus();

    if (process.env.NEXT_RUNTIME === 'nodejs') {
        const enabled = Object.entries(status).filter(([, on]) => on).map(([name]) => name);
        console.info(`[integrations] enabled: ${enabled.length ? enabled.join(', ') : 'none (Supabase + user keys only)'}`);
    }

    if (!status.sentry) return;
    if (process.env.NEXT_RUNTIME === 'nodejs') await import('../sentry.server.config');
    if (process.env.NEXT_RUNTIME === 'edge') await import('../sentry.edge.config');
}

export async function onRequestError(...args: unknown[]) {
    if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
    const Sentry = await import('@sentry/nextjs');
    return (Sentry.captureRequestError as (...a: unknown[]) => void)(...args);
}
