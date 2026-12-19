import type { ForwardResponse, ThreadForward } from '@ab/shared';
import { forwardMessage } from '@/features/messaging/inbox/api/api.forward';

/** One message's forward to these chats keeps its id, so a retry is the same request (rule 8). */
export function requestIdOf(ids: Map<string, string>, key: string): string {
  const known = ids.get(key) ?? crypto.randomUUID();
  ids.set(key, known);
  return known;
}

/**
 * Today's forward path once per message, oldest first and one after another so each chat gets
 * them in order; the per-chat answers of all of them come back as one. A failure stops the rest.
 */
export function forwardAll(bodies: readonly ThreadForward[]): Promise<ForwardResponse> {
  return bodies.reduce<Promise<ForwardResponse>>(
    (done, body) =>
      done.then(async (sofar) => ({
        results: [...sofar.results, ...(await forwardMessage(body)).results],
      })),
    Promise.resolve({ results: [] }),
  );
}
