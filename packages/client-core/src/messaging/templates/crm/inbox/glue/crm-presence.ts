import type { CrmPresenceDeps } from './crm-presence.types';

/**
 * Opening a gated chat tells the team «X is viewing it» once, and marks it read while it is seen
 * (now, or when it is shown again). A failed mark is left: the next open retries. Returns the stop.
 */
export function startCrmPresence(d: CrmPresenceDeps): () => void {
  const target = { id: d.id };
  const read = () =>
    d.writes.read.mutationFn(target).then(
      () => d.invalidate(d.writes.read.staleKeys(target)),
      () => undefined,
    );
  const shown = () => (d.seen() ? void read() : undefined);
  void d.writes.viewing.mutationFn(target).catch(() => undefined);
  shown();
  return d.onShown(shown);
}
