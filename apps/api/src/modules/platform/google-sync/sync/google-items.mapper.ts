import type { Database } from '@ab/db';
import type { ItemResult, SkippedResult } from './google-items.types';

type ItemUpdate = Database['public']['Tables']['google_sync_items']['Update'];
type State = ItemResult['state'];
type ResultOf = { [S in State]: Extract<ItemResult, { state: S }> };
type Patchers = { [S in State]: (r: ResultOf[S], now: Date) => ItemUpdate };

const DONE = { claimed_at: null, claim_token: null } as const;

/** A skipped writer may know ids already; an absent id must not clear the stored one. */
function knownIds(r: SkippedResult): ItemUpdate {
  const google = r.googleId === undefined ? {} : { google_id: r.googleId };
  const parent = r.parentId === undefined ? {} : { google_parent_id: r.parentId };
  return { ...google, ...parent };
}

const PATCHERS: Patchers = {
  synced: (r, now) => ({
    ...DONE,
    state: 'synced',
    google_id: r.googleId,
    google_parent_id: r.parentId,
    content_hash: r.hash,
    last_error: null,
    skip_reason: null,
    planned: null,
    attempts: 0,
    synced_at: now.toISOString(),
  }),
  gone: (r) => ({ ...DONE, state: 'gone', last_error: r.error, skip_reason: null }),
  skipped: (r) => ({
    ...DONE,
    state: 'skipped',
    skip_reason: r.reason,
    planned: r.planned ?? null,
    last_error: null,
    ...knownIds(r),
  }),
  failed: (r) => ({ ...DONE, state: 'failed', last_error: r.error, attempts: r.attempts }),
  retry: (r) => ({
    ...DONE,
    state: 'pending',
    last_error: r.error,
    attempts: r.attempts,
    next_attempt_at: r.at.toISOString(),
  }),
};

function patchFor<S extends State>(state: S, r: ResultOf[S], now: Date): ItemUpdate {
  return PATCHERS[state](r, now);
}

export function patchOf(r: ItemResult, now: Date): ItemUpdate {
  return patchFor(r.state, r, now);
}
