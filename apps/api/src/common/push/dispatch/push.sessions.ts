import type { Db } from '@/common/db/db.module';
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
): Promise<P[]> {
  const all = profiles.flatMap((p) => p.push_tokens);
  if (all.length === 0) return [...profiles];
  const { data, error } = await db
    .from('push_device_sessions')
    .select('token, profile_id, session_id, contested_at, unregistered_at')
    .in('token', all);
  const none = () => profiles.map((p) => ({ ...p, push_tokens: [] }));
  if (error) return none();
  const ids = data.map((b) => b.session_id);
  const live = await orFallback(liveSessions(db, ids), null, 'push live sessions read');
  if (!live) return none();
  const pushable = data.filter(
    (b) => !b.contested_at && !b.unregistered_at && live.has(b.session_id),
  );
  const ok = new Set(pushable.map((b) => `${b.profile_id}|${b.token}`));
  return profiles.map((p) => ({ ...p, push_tokens: p.push_tokens.filter((t) => ok.has(`${p.id}|${t}`)) }));
}
