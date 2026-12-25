import type { DataSendOptions } from '@ab/web-kit/classroom/room/components/room-types';
import { createWire } from '@ab/web-kit/classroom/room/agora/wire';
import type { FakeRtc } from './fake-rtc';

/** Another page of the room: what it sends arrives as Agora brings it, by its uid alone. */
export function aPeer(client: FakeRtc, uid: number) {
  const wire = createWire({
    identity: `peer-${uid}`,
    send: (packet) => {
      client.emit('stream-message', uid, packet);
      return Promise.resolve();
    },
    deliver: () => undefined,
  });
  return {
    send: (payload: Uint8Array, opts: DataSendOptions) => wire.send(payload, opts),
    say: (message: unknown, opts: DataSendOptions) =>
      wire.send(new TextEncoder().encode(JSON.stringify(message)), opts),
  };
}

/** Reads what this page sent, as another page of the room would. */
export async function readSent(client: FakeRtc, identity: string) {
  const letters: { topic: string; to: string[]; text: string }[] = [];
  const wire = createWire({
    identity,
    send: () => Promise.resolve(),
    deliver: (_uid, { topic, to, payload }) =>
      void letters.push({ topic, to, text: new TextDecoder().decode(payload) }),
  });
  for (const [packet] of client.sendStreamMessage.mock.calls) await wire.receive(1, packet);
  return letters;
}
