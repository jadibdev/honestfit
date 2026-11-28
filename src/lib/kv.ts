/** True when Vercel KV / Upstash Redis REST credentials are present. */
export function isKvConfigured(): boolean {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}
