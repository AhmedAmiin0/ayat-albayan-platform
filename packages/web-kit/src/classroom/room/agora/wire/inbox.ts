import { joinBytes } from './join-bytes';
import type { Frame, WireMessage } from './wire.types';
import { MESSAGE_MAX } from './frame';

/** How long a message waits for its next part. */
export const HALF_KEPT_MS = 20_000;

interface Half {
  parts: Map<number, Uint8Array>;
  size: number;
  /** When its last part came: a long message is sent over more than HALF_KEPT_MS. */
  touchedAt: number;
}

const inOrder = ({ parts }: Half): Uint8Array[] =>
  [...parts].toSorted(([a], [b]) => a - b).map(([, body]) => body);

/** The half-received messages, by sender. */
export function createInbox(now: () => number) {
  const senders = new Map<number, Map<number, Half>>();

  const dropOld = () => {
    const oldest = now() - HALF_KEPT_MS;
    for (const halves of senders.values()) {
      const old = [...halves].filter(([, half]) => half.touchedAt < oldest);
      old.forEach(([id]) => halves.delete(id));
    }
  };
  const halvesOf = (uid: number): Map<number, Half> => {
    const known = senders.get(uid) ?? new Map<number, Half>();
    senders.set(uid, known);
    return known;
  };
  const heldBy = (halves: Map<number, Half>): number =>
    [...halves.values()].reduce((sum, half) => sum + half.size, 0);

  const add = (halves: Map<number, Half>, { id, part, body }: Frame): Half => {
    const half = halves.get(id) ?? { parts: new Map(), size: 0, touchedAt: 0 };
    if (!half.parts.has(part)) half.size += body.length;
    half.parts.set(part, half.parts.get(part) ?? body);
    half.touchedAt = now();
    halves.set(id, half);
    return half;
  };

  return {
    /** The whole message once its last part is here, else null. */
    take(uid: number, frame: Frame): WireMessage | null {
      dropOld();
      const halves = halvesOf(uid);
      const half = add(halves, frame);
      const whole = half.parts.size === frame.parts;
      if (whole || heldBy(halves) > MESSAGE_MAX) halves.delete(frame.id);
      return whole ? { deflated: frame.deflated, body: joinBytes(inOrder(half)) } : null;
    },
    forget: (uid: number): void => void senders.delete(uid),
  };
}
