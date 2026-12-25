import type { AgoraPerson } from '@ab/schedule';
import { vi } from 'vitest';
import type { MediaChoice } from '@ab/web-kit/classroom/room/components/room-types';
import { createAgoraRoom } from '@ab/web-kit/classroom/room/agora/agora-room';
import type { AgoraSeat, SeatApi } from '@ab/web-kit/classroom/room/agora/seat';
import { sdk } from './fake-sdk';
import { aPerson } from './people.builder';
import { aSeat } from './seat.builder';

/** Mine in the people route, as aSeat(): uid 1. */
export const ME = aPerson(1, { role: 'teacher', name: 'هدى', share_allowed: true });

/** The seat routes, answering from `people`, which a test changes as the api would. */
export function fakeApi(people: AgoraPerson[]) {
  return {
    people: vi.fn<SeatApi['people']>(() => Promise.resolve([...people])),
    token: vi.fn<SeatApi['token']>(() => Promise.resolve('next-token')),
    screen: vi.fn<SeatApi['screen']>(() => Promise.resolve({ token: 'screen-token', uid: 1001 })),
  };
}

/** One page's room over the fake SDK, not connected yet. */
export function openRoom(others: AgoraPerson[] = [], seat: AgoraSeat = aSeat(), me = ME) {
  sdk.reset();
  const people = [me, ...others];
  const api = fakeApi(people);
  const room = createAgoraRoom(seat, api);
  const client = sdk.main();
  const connect = (media?: MediaChoice) => room.connect('', 'join-token', media);
  const tileOf = (key: string) => room.snapshot().tiles.find((tile) => tile.key === key);
  const keys = () => room.snapshot().tiles.map((tile) => tile.key);
  /** The api has named the people: until then a tile of mine carries my role as its name. */
  const named = () =>
    vi.waitFor(() => {
      if (tileOf(seat.agora.identity)?.name !== me.name) throw new Error('not named yet');
    });
  return { room, api, people, client, connect, named, tileOf, keys };
}
