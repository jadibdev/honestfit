export const APP_CONFIG = {
    UPLOAD: {
        MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
        ALLOWED_MIME_TYPES: ['application/pdf', 'text/plain'],
    },
    LLM: {
        MODEL: 'gpt-4o-mini',
        MAX_RETRIES: 3,
        TIMEOUT_MS: 55000,
        JITTER_MS: 1000,
        CIRCUIT_BREAKER_THRESHOLD: 5,
    },
    PACKS: {
        pack_50: { price_cents: 500, generations: 50 },
        pack_120: { price_cents: 900, generations: 120 },
        pack_250: { price_cents: 1500, generations: 250 },
    },
    LIMITS: {
        FREE_LIMIT: 3, // Free generations for new users
        MAX_STORED_APPLICATIONS: 50, // Per-user cap on saved applications (override: MAX_STORED_APPLICATIONS)
    },
};

export type GenerationPackId = keyof typeof APP_CONFIG.PACKS;

/** Per-user cap on saved applications. Env override for self-hosters. */
export function getMaxStoredApplications(): number {
    const fromEnv = Number(process.env.MAX_STORED_APPLICATIONS);
    return Number.isInteger(fromEnv) && fromEnv > 0 ? fromEnv : APP_CONFIG.LIMITS.MAX_STORED_APPLICATIONS;
}
