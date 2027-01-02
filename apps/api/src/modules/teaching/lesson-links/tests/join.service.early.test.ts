import { teacherJoinTargetSchema } from '@ab/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { joinOf, LESSON_ID, ORIGIN } from './teacher-join.test-util';

const PAGE = {
  ...{ where: 'external', lesson_id: LESSON_ID, url: `${ORIGIN}/classroom/${LESSON_ID}` },
  opens_at: '2026-11-06T11:45:00.000Z',
};
const ROOM = { where: 'classroom', lesson_id: LESSON_ID, url: null };

describe('the staff app before our classroom opens for the teacher', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is told when it opens, beside the classroom page an installed app opens instead', async () => {
    const early = await joinOf().app('2026-11-06T11:44:59Z');
    expect(early).toEqual(PAGE);
    expect(teacherJoinTargetSchema.parse(early)).toEqual(PAGE);
  });

  it('a link of an alert or a calendar entry, pressed weeks ahead, too', async () => {
    expect(await joinOf().app('2026-10-10T08:00:00Z')).toEqual(PAGE);
  });

  it('from 15 minutes before the start, and while the lesson runs: the room', async () => {
    expect(await joinOf().app('2026-11-06T11:45:00Z')).toEqual(ROOM);
    expect(await joinOf().app('2026-11-06T12:20:00Z')).toEqual(ROOM);
  });

  it('the academy opens rooms 10 minutes ahead: that hour, as the room’s own join holds', async () => {
    const opens_at = '2026-11-06T11:50:00.000Z';
    expect(await joinOf({}, 10).app('2026-11-06T11:48:00Z')).toEqual({ ...PAGE, opens_at });
    expect(await joinOf({}, 10).app(opens_at)).toEqual(ROOM);
  });

  it('the academy opens rooms 30 minutes ahead: a teacher still enters 15 minutes ahead', async () => {
    expect(await joinOf({}, 30).app('2026-11-06T11:40:00Z')).toEqual(PAGE);
    expect(await joinOf({}, 30).app('2026-11-06T11:45:00Z')).toEqual(ROOM);
  });

  it('a room opened early by staff: the room from that minute', async () => {
    const opened = { room_opened_at: '2026-11-06T11:20:00Z' };
    expect(await joinOf(opened).app('2026-11-06T11:20:00Z')).toEqual(ROOM);
    expect(await joinOf(opened, 10).app('2026-11-06T11:20:00Z')).toEqual(ROOM);
  });

  it('a test login is never held back: the room’s own join decides', async () => {
    expect(await joinOf().app('2026-10-10T08:00:00Z', { isTest: true })).toEqual(ROOM);
  });

  it('a lesson on Google Meet has no such hour: its own link, no times read', async () => {
    const url = 'https://meet.google.com/abc-defg-hij';
    const onMeet = joinOf({ meeting_mode: 'static', meeting_link: url });
    expect(await onMeet.app('2026-11-06T10:00:00Z')).toMatchObject({ url });
    expect(onMeet.repo.roomTimes).not.toHaveBeenCalled();
  });
});
