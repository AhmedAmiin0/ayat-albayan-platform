import type { Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';

interface UnregisteredMark {
  profileId: string;
  tokens: readonly string[];
  /** The push row's created_at (the database clock): bindings claimed afresh since are spared. */
  before: string;
}

/**
 * The tokens Expo reported DeviceNotRegistered, on a push ticket or a receipt: their bindings are
 * marked, never deleted. The app re-registers the same Expo token on every start, so a deleted
 * binding came straight back and was pushed to again; a marked one gets no push (liveTokens) until
 * claim_push_device sees a new device (migration 20261221000200). Only this profile's bindings (a
 * phone handed on since keeps its new owner), only those claimed at or before the push, only those
 * not marked yet. Returns the tokens it marked.
 */
export async function markUnregistered(db: Db, mark: UnregisteredMark): Promise<string[]> {
  const { data, error } = await db
    .from('push_device_sessions')
    .update({ unregistered_at: new Date().toISOString() })
    .eq('profile_id', mark.profileId)
    .in('token', mark.tokens)
    .lte('created_at', mark.before)
    .is('unregistered_at', null)
    .select('token');
  if (error) throw pgError(error);
  return data.map((b) => b.token);
}
