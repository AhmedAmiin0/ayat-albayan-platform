import type { Db } from '@/common/db/db.module';
import { readChunked } from '@/common/db/read-all';
import { orFallback } from '@/common/infra/errors';

/**
 * The given auth sessions that are still live (migration 700's push_live_sessions: not ended, not
 * past not_after, the user neither banned nor deleted). A device push goes only to a token or a
 * browser bound to one of them: a session that ended without a sign-out reaching us hears nothing.
 */
export async function liveSessions(db: Db, ids: readonly (string | null)[]): Promise<Set<string>> {
  const wanted = [...new Set(ids.filter((id): id is string => id !== null))];
  if (wanted.length === 0) return new Set();
  const { data, error } = await db.rpc('push_live_sessions', { p_ids: wanted });
  if (error) throw new Error(error.message);
  return new Set(data);
}

const BINDING =
  'token, profile_id, session_id, contested_at, unregistered_at, ring_channel, call_screen';

/**
 * Each profile's app tokens that may get a push: on the profile, bound to that same profile
 * (push_device_sessions) and to a live session, and not contested (another profile asked for it
 * without its device key: the phone may have changed hands, migration 720). An unbound token (registered before migration 700,
 * or by the previous API) waits until the app registers it again on its next start. A token FCM
 * reported DeviceNotRegistered (unregistered_at) waits until its phone shows a new device
 * (migration 20261221000200). A failed lookup means no device push (fail closed), never a lost
 * bell row: the caller still writes those.
 */
export async function liveTokens<P extends { id: string; push_tokens: string[] }>(
  db: Db,
  profiles: readonly P[],
): Promise<(P & { ring_tokens: string[]; call_tokens: string[] })[]> {
  const none = () =>
    profiles.map((p) => ({ ...p, push_tokens: [], ring_tokens: [], call_tokens: [] }));
  const all = profiles.flatMap((p) => p.push_tokens);
  if (all.length === 0) return none();
  // Chunked: an Expo token is longer than a uuid, so a long list would pass the URL limit.
  const read = readChunked(all, (chunk) =>
    db.from('push_device_sessions').select(BINDING).in('token', chunk),
  );
  const data = await orFallback(read, null, 'push device bindings read');
  if (!data) return none();
  const live = await orFallback(liveSessions(db, data.map((b) => b.session_id)), null, 'push live sessions read');
  if (!live) return none();
  const pushable = data.filter(
    (b) => !b.contested_at && !b.unregistered_at && live.has(b.session_id),
  );
  const keysOf = (bs: typeof pushable) => new Set(bs.map((b) => `${b.profile_id}|${b.token}`));
  const ok = keysOf(pushable);
  // docs/76 §5: the phones that created the ring channel; any other gets a ring on default.
  const ring = keysOf(pushable.filter((b) => b.ring_channel));
  // docs/79 §3: the phones with the call screen; only they may get a data-only call.
  const call = keysOf(pushable.filter((b) => b.call_screen));
  return profiles.map((p) => {
    const mine = (keys: Set<string>) => p.push_tokens.filter((t) => keys.has(`${p.id}|${t}`));
    return { ...p, push_tokens: mine(ok), ring_tokens: mine(ring), call_tokens: mine(call) };
  });
}
