import { describe, expect, it } from 'vitest';
import { errorCode } from '@/common/http/errors';
import { MEETING_ROOM, NOW, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import { LESSON } from '@/modules/teaching/classroom/classroom.fakes';
import { agoraRoom, passOf } from './agora-room.fakes';

type Room = ReturnType<typeof agoraRoom>;
const IP = '203.0.113.7';
const hoursOn = (h: number): Date => new Date(NOW.getTime() + h * 3_600_000);

const refusal = async (room: Room, pass = passOf(), now = NOW): Promise<unknown[]> => {
  const failed: unknown = await room.service.token({ pass, ip: IP }, now).catch((e: unknown) => e);
  const status = (failed as { getStatus?: () => number }).getStatus?.();
  return [status, errorCode(failed)];
};
const inMeeting = seat({ room: MEETING_ROOM });
const meetingPass = passOf(1001, MEETING_ROOM);

describe('the door of the seat routes', () => {
  it('401 pass_invalid for a pass we did not sign or that ended, before any read', async () => {
    const room = agoraRoom();
    expect(await refusal(room, 'made-up')).toEqual([401, 'pass_invalid']);
    expect(await refusal(room, passOf(), hoursOn(6))).toEqual([401, 'pass_invalid']);
    expect(await refusal(agoraRoom(seat(), null))).toEqual([401, 'pass_invalid']);
    expect(room.seats.byUid).not.toHaveBeenCalled();
  });

  it('401 pass_invalid when the seat is not there, or is in another room', async () => {
    expect(await refusal(agoraRoom(null))).toEqual([401, 'pass_invalid']);
    expect(await refusal(agoraRoom(inMeeting))).toEqual([401, 'pass_invalid']);
  });

  it('403 removed_from_room for a removed seat, and once its link is blocked', async () => {
    const gone = agoraRoom(seat({ removed_at: NOW.toISOString() }));
    expect(await refusal(gone)).toEqual([403, 'removed_from_room']);
    const blocked = agoraRoom();
    blocked.moderation.isBlocked.mockResolvedValue(true);
    expect(await refusal(blocked)).toEqual([403, 'removed_from_room']);
  });

  it('410 lesson_ended once it was ended for everyone, or is gone', async () => {
    const room = agoraRoom();
    room.lessons.lesson.mockResolvedValueOnce({ ...LESSON, room_ended_at: NOW.toISOString() });
    expect(await refusal(room)).toEqual([410, 'lesson_ended']);
    room.lessons.lesson.mockResolvedValueOnce(null);
    expect(await refusal(room)).toEqual([410, 'lesson_ended']);
  });

  it('a lesson past its planned end stays open to whoever is inside', async () => {
    const late = agoraRoom();
    const now = hoursOn(3);
    const answer = late.service.token({ pass: passOf(1001, undefined, hoursOn(2)), ip: IP }, now);
    await expect(answer).resolves.toHaveProperty('token');
  });

  it('410 meeting_ended once it ended, was cancelled, or is gone; nobody is blocked in one', async () => {
    const room = agoraRoom(inMeeting);
    room.moderation.isBlocked.mockResolvedValue(true);
    await expect(room.service.token({ pass: meetingPass, ip: IP }, NOW)).resolves.toBeDefined();
    const at = NOW.toISOString();
    for (const ended of [{ ends_at: at }, { cancelled_at: at }, { revoked: true }]) {
      room.meetings.byId.mockResolvedValueOnce({ ...room.MEETING, ...ended });
      expect(await refusal(room, meetingPass)).toEqual([410, 'meeting_ended']);
    }
    room.meetings.byId.mockResolvedValueOnce(null);
    expect(await refusal(room, meetingPass)).toEqual([410, 'meeting_ended']);
  });

  it.each(['cloud', 'local', null])('409 room_moved when the room is on %s now', async (server) => {
    const room = agoraRoom();
    room.servers.serverOf.mockResolvedValue(server);
    expect(await refusal(room)).toEqual([409, 'room_moved']);
  });

  it('401 for a signed pass whose room is no classroom room', async () => {
    const odd = 'lobby';
    expect(await refusal(agoraRoom(seat({ room: odd })), passOf(1001, odd))).toEqual([
      401,
      'pass_invalid',
    ]);
  });
});
