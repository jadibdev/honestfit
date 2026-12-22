// Shared (client + server) constants for bring-your-own-key (BYOK) requests.
// The user's key travels only in these request headers. It is never stored
// server-side and must never be logged.

export const AI_KEY_HEADER = 'x-ai-api-key';
export const AI_BASE_URL_HEADER = 'x-ai-base-url';
export const AI_MODEL_HEADER = 'x-ai-model';

export const AI_SENSITIVE_HEADERS = [AI_KEY_HEADER, 'authorization', 'cookie'] as const;

export const DEFAULT_GENERATION_MODEL = 'gpt-6-luna';
export const DEFAULT_ANALYSIS_MODEL = 'gpt-6-luna';
