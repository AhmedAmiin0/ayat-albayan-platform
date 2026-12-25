import { createWire, type WireLetter } from '@ab/web-kit/classroom/room/agora/wire';

export const random = (length: number) =>
  Uint8Array.from({ length }, () => Math.floor(Math.random() * 256));

/** Two ends of one channel: what `from` sends is given to `to` as uid 7. */
export function wirePair(identity = 'guest-1') {
  const packets: Uint8Array[] = [];
  const got: WireLetter[] = [];
  const from = createWire({
    identity: 'teacher-1',
    send: (p) => Promise.resolve(void packets.push(p)),
    deliver: () => undefined,
  });
  const to = createWire({
    identity,
    send: () => Promise.resolve(),
    deliver: (_uid, letter) => void got.push(letter),
  });
  const carry = () => Promise.all(packets.splice(0).map((p) => to.receive(7, p)));
  return { from, to, packets, got, carry };
}
