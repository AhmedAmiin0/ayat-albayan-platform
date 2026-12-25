import { describe, expect, it } from 'vitest';
import { AgoraError } from '@/modules/teaching/classroom/agora';
import { LESSON_ROOM, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import { agoraControl } from '@/modules/teaching/classroom/engines/room-control.fakes';

const FOUR_HOURS = 4 * 60 * 60;
const who = { room: LESSON_ROOM, identity: seat().identity };
const stop = { ...who, role: 'guest', allow: false } as const;
const refused = { status: 502, response: { code: 'livekit_error' } };
const BUSY = new AgoraError(429, 'Too Many Requests');

describe('AgoraRoomControl: the right to share a screen', () => {
  it('a share right is written on the seat', async () => {
    const t = agoraControl({ seats: [seat()] });
    await t.control.setScreenShare({ ...who, role: 'guest', allow: true });
    expect(t.steps).toEqual([['share', 1001, true]]);
  });

  it('taking it back also puts the screen out, for the life of the token it holds', async () => {
    const t = agoraControl({ seats: [seat({ share_allowed: true })] });
    await t.control.setScreenShare({ ...who, role: 'guest', allow: false });
    expect(t.steps).toEqual([
      ['share', 1001, false],
      ['banned', LESSON_ROOM, [2001], FOUR_HOURS],
      ['to ban', 1001, []],
    ]);
  });

  it('taking it back again also bans the one whose ban Agora refused the first time', async () => {
    const t = agoraControl({ seats: [seat({ screen_uid: 2002, retired_screens: [2001] })] });
    await t.control.setScreenShare({ ...who, role: 'guest', allow: false });
    expect(t.steps).toContainEqual(['banned', LESSON_ROOM, [2002, 2001], FOUR_HOURS]);
  });

  it('one that is out is forgotten, so the tenth stop asks Agora no more than the first', async () => {
    const t = agoraControl({ seats: [seat({ screen_uid: 2002, retired_screens: [2001] })] });
    await t.control.setScreenShare(stop);
    expect(t.steps.at(-1)).toEqual(['to ban', 1001, []]);
  });

  it('502 while an old one is still not out: it may be the one that is showing', async () => {
    const one = seat({ screen_uid: 2002, retired_screens: [2001] });
    const t = agoraControl({ seats: [one], fails: BUSY, spares: [2001] });
    await expect(t.control.setScreenShare(stop)).rejects.toMatchObject(refused);
    expect(t.steps).toContainEqual(['banned', LESSON_ROOM, [2002], FOUR_HOURS]);
    expect(t.steps.at(-1)).toEqual(['to ban', 1001, [2001]]);
  });

  it('502 when the screen is not out, and the next stop asks for it again', async () => {
    const t = agoraControl({ seats: [seat()], fails: BUSY });
    await expect(t.control.setScreenShare(stop)).rejects.toMatchObject(refused);
    expect(t.steps.at(-1)).toEqual(['to ban', 1001, [2001]]);
  });
});
