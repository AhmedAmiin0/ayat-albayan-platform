import { vi } from 'vitest';
import type { RoomClient } from '@ab/web-kit/classroom/room/components/room-types';
import { lazyRoom } from '@ab/web-kit/classroom/room/engine/lazy-room';
import { fakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';

export const URL = 'wss://lk.test';
export const TOKEN = 'tok';

/** An engine whose SDK arrives only when the test says so. */
export function loading() {
  const client = fakeClient({ status: 'connecting' });
  const make = vi.fn(() => client);
  let arrive: () => void = () => undefined;
  let fail: (cause: unknown) => void = () => undefined;
  const sdk = new Promise<() => RoomClient>((ok, no) => {
    arrive = () => ok(make);
    fail = no;
  });
  return { room: lazyRoom(() => sdk), client, make, arrive, fail };
}
