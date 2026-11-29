import { createInboxLive, type LiveKey } from '@ab/client-core';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * The app's one live state (docs/12 §15): realtime up or not, what is on screen. The open
 * chat owns the badge (docs/43 AU6): its delta stamps a new message read and useInboxRead
 * refreshes the badge.
 */
export const inboxLive = createInboxLive({ chatOwnsBadge: true });

const subscribeLive = (listener: () => void) => inboxLive.subscribe(listener);
const isLive = () => inboxLive.isLive();

/** Whether the realtime channel is SUBSCRIBED: the polls slow to INBOX_FALLBACK_MS while it is. */
export function useInboxLive(): boolean {
  return useSyncExternalStore(subscribeLive, isLive);
}

/**
 * `key` refreshes on its events while `onScreen`; when covered, a change waits for its return.
 * null: this mount is not a live target (a picker), so it neither watches nor forgets the key.
 */
export function useLiveWatch(key: LiveKey | null, onScreen: boolean): void {
  useEffect(() => (key && onScreen ? inboxLive.watch(key) : undefined), [key, onScreen]);
  useEffect(() => (key ? () => inboxLive.forget(key) : undefined), [key]);
}
