import { describe, expect, it } from 'vitest';
import { errorCode } from '@/common/http/errors';
import {
  AGORA,
  LESSON_ID,
  MEETING_ROOM,
  NOW,
  seat,
} from '@/modules/teaching/classroom/agora/agora.fakes';
import { readAgoraToken } from '@/modules/teaching/classroom/agora/token/agora-token.fakes';
import { LESSON } from '@/modules/teaching/classroom/classroom.fakes';
import { agoraRoom, passOf } from './agora-room.fakes';

// How long the pass of a join gives new tokens (docs/82 §2): as on LiveKit, who is inside may stay
// past the planned end, and who went out comes back only as a new join would.

const minutesAfterEnd = (min: number): Date => new Date(Date.parse(LESSON.ends_at) + min * 60_000);
const teacher = seat({ role: 'teacher', identity: 'teacher-0123456789ab', share_allowed: true });

function asking(now: Date, room = agoraRoom(teacher), pass = passOf(1001, teacher.room, now)) {
  const call = { pass, ip: '203.0.113.7' };
  const secondsOf = ({ token }: { token: string }) =>
    readAgoraToken(token, AGORA.appCertificate).seconds;
  return {
    room,
    token: () => room.service.token(call, now).then(secondsOf, errorCode),
    screen: () => room.service.screen({ ...call, kind: 'board' }, now).then(secondsOf, errorCode),
    people: () => room.service.people(call, now),
  };
}
const gone = (room = agoraRoom(teacher)) => {
  room.usage.hasLeft.mockResolvedValue(true);
  return room;
};

describe('a new token after the planned end', () => {
  it('is a whole one for who is still inside, however late', async () => {
    const late = asking(minutesAfterEnd(180));
    expect([await late.token(), await late.screen()]).toEqual([4 * 3600, 4 * 3600]);
  });

  it('who went out gets one only until the join window closes', async () => {
    const back = asking(minutesAfterEnd(10), gone());
    expect(await back.token()).toBe(110 * 60);
    expect(await back.screen()).toBe(110 * 60);
  });

  it('and none after it: 410 join_closed, for the screen too', async () => {
    const late = asking(minutesAfterEnd(121), gone());
    expect([await late.token(), await late.screen()]).toEqual(['join_closed', 'join_closed']);
    await expect(late.people()).resolves.toHaveProperty('people');
  });
});

describe('a new token before it', () => {
  it('is never a question of who is inside', async () => {
    const early = asking(NOW, gone());
    expect(await early.token()).toBe(4 * 3600);
    expect(early.room.usage.hasLeft).not.toHaveBeenCalled();
  });

  it.each(['cancelled_by_admin', 'rescheduled'])(
    '410 join_closed for a lesson %s since',
    async (status) => {
      const room = agoraRoom(teacher);
      room.lessons.lesson.mockResolvedValue({ ...LESSON, id: LESSON_ID, status });
      expect(await asking(NOW, room).token()).toBe('join_closed');
    },
  );
});

describe('a new token in a meeting', () => {
  const inMeeting = (now: Date, times: { starts_at: string; planned_end_at: string } | null) => {
    const room = gone(agoraRoom({ ...teacher, room: MEETING_ROOM }));
    room.meetings.byId.mockResolvedValue({ ...room.MEETING, ...times });
    return asking(now, room, passOf(1001, MEETING_ROOM, now));
  };
  const planned = { starts_at: LESSON.starts_at, planned_end_at: LESSON.ends_at };

  it('without times there is no join window', async () => {
    const late = inMeeting(minutesAfterEnd(180), null);
    expect(await late.token()).toBe(4 * 3600);
    expect(late.room.lessons.lesson).not.toHaveBeenCalled();
  });

  it('a planned one has the window of a lesson: who went out comes back only until it closes', async () => {
    expect(await inMeeting(minutesAfterEnd(10), planned).token()).toBe(110 * 60);
    const late = inMeeting(minutesAfterEnd(121), planned);
    expect([await late.token(), await late.screen()]).toEqual(['join_closed', 'join_closed']);
  });

  it('and who is still inside it may stay', async () => {
    const late = inMeeting(minutesAfterEnd(121), planned);
    late.room.usage.hasLeft.mockResolvedValue(false);
    expect(await late.token()).toBe(4 * 3600);
  });
});
