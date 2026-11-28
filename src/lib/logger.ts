import { redactDeep, redactSecrets } from '@/lib/ai/redact';

// Structured logger. Message and metadata are redacted so API keys and bearer
// tokens never reach the logs.
function line(level: 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>) {
    return JSON.stringify({ level, message: redactSecrets(message), ...(meta ? redactDeep(meta) : {}) });
}

export const logger = {
    info: (message: string, meta?: Record<string, unknown>) => {
        console.log(line('info', message, meta));
    },
    warn: (message: string, meta?: Record<string, unknown>) => {
        console.warn(line('warn', message, meta));
    },
    error: (message: string, meta?: Record<string, unknown>) => {
        console.error(line('error', message, meta));
    },
};
