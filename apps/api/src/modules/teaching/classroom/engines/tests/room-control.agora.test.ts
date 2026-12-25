import { describe, expect, it } from 'vitest';
import { AgoraError } from '@/modules/teaching/classroom/agora';
import { LESSON_ROOM, NOW, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import { agoraControl } from '@/modules/teaching/classroom/engines/room-control.fakes';
import type { RoomControl } from '@/modules/teaching/classroom/engines/room-control.port';

const FOUR_HOURS = 4 * 60 * 60;
const who = { room: LESSON_ROOM, identity: seat().identity };
const person = { room: LESSON_ROOM, inside: [who.identity], left: [] };
const missing = { status: 404, response: { code: 'participant_not_found' } };
const refused = { status: 502, response: { code: 'livekit_error' } };
const removed = seat({ removed_at: NOW.toISOString() });

describe('AgoraRoomControl: one person', () => {
  it.each([
    ['remove', (c: RoomControl) => c.remove(who)],
    ['revokeAndRemove', (c: RoomControl) => c.revokeAndRemove(person)],
  ] as const)(
    '%s: the seat is dead first, then both of its numbers are out for the life of a token',
    async (_name, act) => {
      const t = agoraControl({ seats: [seat()] });
      await act(t.control);
      expect(t.steps).toEqual([
        ['removed', LESSON_ROOM, who.identity],
        ['banned', LESSON_ROOM, [1001, 2001], FOUR_HOURS],
      ]);
    },
  );

  it('the screens a stop took from the seat go too: their tokens are still good', async () => {
    const t = agoraControl({ seats: [seat({ screen_uid: 2003, retired_screens: [2001, 2002] })] });
    await t.control.remove(who);
    const banned = ['banned', LESSON_ROOM, [1001, 2003, 2001, 2002], FOUR_HOURS];
    expect(t.steps).toContainEqual(banned);
  });

  it('someone who never took a seat is already gone', async () => {
    const t = agoraControl({ seats: [] });
    await expect(t.control.remove(who)).resolves.toBeUndefined();
    expect(t.steps).toEqual([['removed', LESSON_ROOM, who.identity]]);
  });

  it('a removal that Agora refuses is 502, and the seat stays dead', async () => {
    const t = agoraControl({ seats: [seat()], fails: new AgoraError(500, 'internal') });
    await expect(t.control.remove(who)).rejects.toMatchObject(refused);
    expect(t.steps).toEqual([['removed', LESSON_ROOM, who.identity]]);
  });

  it('mute only checks the seat: the muter tells the page itself', async () => {
    const t = agoraControl({ seats: [seat()] });
    await t.control.mute({ ...who, source: 'microphone' });
    expect(t.steps).toEqual([]);
  });

  it.each([
    ['nobody we seated', []],
    ['someone removed', [removed]],
  ])('mute and share: 404 for %s', async (_who, seats) => {
    const { control, steps } = agoraControl({ seats });
    await expect(control.mute({ ...who, source: 'camera' })).rejects.toMatchObject(missing);
    const share = control.setScreenShare({ ...who, role: 'guest', allow: false });
    await expect(share).rejects.toMatchObject(missing);
    expect(steps).toEqual([]);
  });
});

describe('AgoraRoomControl: the room', () => {
  it('close puts everyone out, briefly: a lesson that is reopened must let them back in', async () => {
    const t = agoraControl({ seats: [seat()] });
    expect(await t.control.close(LESSON_ROOM, NOW)).toBe(true);
    expect(t.steps).toEqual([
      ['closed', LESSON_ROOM, 10],
      ['remembered', LESSON_ROOM, NOW],
    ]);
  });

  it('close passes a refusal on: the job counts it, and the room keeps its age', async () => {
    const t = agoraControl({ seats: [], fails: new AgoraError(500, 'internal') });
    await expect(t.control.close(LESSON_ROOM, NOW)).rejects.toThrow(AgoraError);
    expect(t.steps).toEqual([]);
  });

  it('list leaves out the rooms Agora says are empty, and keeps one it cannot tell about', async () => {
    const open = ['someone', 'nobody', 'absent', 'refused', 'unknown'] as const;
    const t = agoraControl({
      seats: [],
      open: open.map((name) => ({ name, createdAt: NOW })),
      inside: Object.fromEntries(open.map((name) => [name, name])),
    });
    const names = (await t.control.list()).map((r) => r.name);
    expect(names).toEqual(['someone', 'refused', 'unknown']);
  });
});
