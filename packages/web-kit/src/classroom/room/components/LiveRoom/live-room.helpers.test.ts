import { describe, expect, it } from 'vitest';
import { roomKit } from '@ab/web-kit/classroom/flow/room-kit';
import { EMPTY_SNAPSHOT } from '@ab/web-kit/classroom/room/components/room-types';
import { tile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { waitingOf } from './live-room.helpers';

const FAMILY = roomKit({ variant: 'family', context: { title: 'حلقة', waiting: '00:03:30' } });
const [me, teacher] = [tile({ key: 'me', isLocal: true }), tile({ key: 'teacher' })];

describe('waitingOf: the stage in place of the empty grid', () => {
  it('is on for a family alone in the room, joining until it is connected', () => {
    const joining = waitingOf(FAMILY, EMPTY_SNAPSHOT);
    expect(joining).toEqual({ on: true, joining: true, note: '00:03:30' });
    const inside = waitingOf(FAMILY, { ...EMPTY_SNAPSHOT, status: 'connected', tiles: [me] });
    expect(inside).toMatchObject({ on: true, joining: false });
  });

  it('is off with someone else inside, and for staff', () => {
    const both = { ...EMPTY_SNAPSHOT, tiles: [me, teacher] };
    expect(waitingOf(FAMILY, both).on).toBe(false);
    expect(waitingOf(roomKit({}), EMPTY_SNAPSHOT).on).toBe(false);
  });
});
