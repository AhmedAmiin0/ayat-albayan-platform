/**
 * REDIS_URL (bootstrap env only, docs/25 §5: never a database integration key): `redis://` or
 * `rediss://`, e.g. redis://ayat-redis:6379 on the compose network. Unset or blank = no Redis, every
 * cache stays in its own process. A malformed value is refused (null, so the
 * cache stays in memory) and `onBad` gets a reason that never contains the value (it may carry a
 * password).
 */
export function redisUrl(
  source: NodeJS.ProcessEnv = process.env,
  onBad: (reason: string) => void = () => undefined,
): string | null {
  const raw = (source.REDIS_URL ?? '').trim();
  if (raw === '') return null;
  const reason = badRedisUrl(raw);
  if (reason === null) return raw;
  onBad(reason);
  return null;
}

const REDIS_PROTOCOLS: ReadonlySet<string> = new Set(['redis:', 'rediss:']);

/** Why the value is refused, or null when it is a redis URL. */
function badRedisUrl(raw: string): string | null {
  if (!URL.canParse(raw)) return 'REDIS_URL is not a valid URL';
  const ok = REDIS_PROTOCOLS.has(new URL(raw).protocol);
  return ok ? null : 'REDIS_URL must start with redis:// or rediss://';
}
