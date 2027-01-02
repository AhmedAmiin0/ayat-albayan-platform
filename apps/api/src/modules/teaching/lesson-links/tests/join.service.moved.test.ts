import { afterEach, describe, expect, it, vi } from 'vitest';
import { joinOf, LESSON_ID, ORIGIN } from './teacher-join.test-util';

const ROOM = `${ORIGIN}/classroom/${LESSON_ID}`;

describe('a join link after its lesson changed (read when it is pressed)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('moved to a later day: the sent link opens the room then, until two hours past its end', async () => {
    const moved = { starts_at: '2026-11-20T12:00:00Z', ends_at: '2026-11-20T12:30:00Z' };
    expect(await joinOf(moved).browser('2026-11-20T11:55:00Z')).toBe(ROOM);
    expect(await joinOf(moved).app('2026-11-20T11:55:00Z')).toMatchObject({ where: 'classroom' });
    expect(await joinOf(moved).browser('2026-11-20T14:30:00Z')).toBeNull();
  });

  it('not moved: closed two hours after the end, however long the signature lives', async () => {
    expect(await joinOf().browser('2026-11-06T14:29:59Z')).toBe(ROOM);
    expect(await joinOf().browser('2026-11-06T14:30:00Z')).toBeNull();
    expect(await joinOf().app('2026-11-06T14:30:00Z')).toBeNull();
  });

  it('given to another teacher, moved to another row or cancelled: nothing', async () => {
    const other = '00000000-0000-4000-8000-0000000000b2';
    for (const gone of [
      { teacher_id: other },
      { status: 'rescheduled' },
      { status: 'cancelled_by_admin' },
    ]) {
      expect(await joinOf(gone).browser('2026-11-06T12:05:00Z')).toBeNull();
      expect(await joinOf(gone).app('2026-11-06T12:05:00Z')).toBeNull();
    }
  });

  it('changed to Google Meet: its Meet link, in the browser and in the app', async () => {
    const url = 'https://meet.google.com/abc-defg-hij';
    const onMeet = joinOf({ meeting_mode: 'static', meeting_link: url });
    expect(await onMeet.browser('2026-11-06T12:05:00Z')).toBe(url);
    const target = { where: 'external', lesson_id: LESSON_ID, url };
    expect(await onMeet.app('2026-11-06T12:05:00Z')).toEqual(target);
  });
});
