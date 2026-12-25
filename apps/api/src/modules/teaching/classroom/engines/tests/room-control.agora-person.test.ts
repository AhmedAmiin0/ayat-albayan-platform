import { describe, expect, it, vi } from 'vitest';
import { AgoraError } from '@/modules/teaching/classroom/agora';
import { LESSON_ROOM, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import { agoraControl } from '@/modules/teaching/classroom/engines/room-control.fakes';

// One person, several joins: two tabs open, and a page that was reloaded before.

const FOUR_HOURS = 4 * 60 * 60;
const TAB = seat({ uid: 11, screen_uid: 12, identity: 'guest-000000000001' });
const OTHER_TAB = seat({ uid: 21, screen_uid: 22, identity: 'guest-000000000002' });
const RELOADED = seat({ uid: 31, screen_uid: 32, identity: 'guest-000000000003' });
const seats = [RELOADED, OTHER_TAB, TAB];
const person = {
  room: LESSON_ROOM,
  inside: [TAB.identity, OTHER_TAB.identity],
  left: [RELOADED.identity],
};
const refused = { status: 502, response: { code: 'livekit_error' } };
const BUSY = new AgoraError(429, 'Too Many Requests');
const settled = () => vi.waitFor(() => undefined);

describe('AgoraRoomControl.revokeAndRemove: every seat of one person', () => {
  it('all of them are dead before the first ban; who is inside goes first, then the rest', async () => {
    const t = agoraControl({ seats });
    await t.control.revokeAndRemove(person);
    await settled();
    expect(t.steps).toEqual([
      ['removed', LESSON_ROOM, TAB.identity, OTHER_TAB.identity, RELOADED.identity],
      ['banned', LESSON_ROOM, [11, 12, 21, 22], FOUR_HOURS],
      ['banned', LESSON_ROOM, [31, 32], FOUR_HOURS],
    ]);
  });

  it('502 when one who is inside is not out, and every other seat is out all the same', async () => {
    const t = agoraControl({ seats, fails: BUSY, spares: [21] });
    await expect(t.control.revokeAndRemove(person)).rejects.toMatchObject(refused);
    await settled();
    expect(t.steps.slice(1)).toEqual([
      ['banned', LESSON_ROOM, [11, 12, 22], FOUR_HOURS],
      ['banned', LESSON_ROOM, [31, 32], FOUR_HOURS],
    ]);
  });

  it('a seat they had left is no error of the staff member: the person is out', async () => {
    const t = agoraControl({ seats, fails: BUSY, spares: [31] });
    await expect(t.control.revokeAndRemove(person)).resolves.toBeUndefined();
  });
});
