import { afterEach, describe, expect, it, vi } from 'vitest';
import { BUTTON, joinOf, LESSON_ID, ORIGIN } from './teacher-join.test-util';

const PAGE = `${ORIGIN}/classroom/${LESSON_ID}`;
const MEET = 'https://meet.google.com/abc-defg-hij';
const DURING = '2026-11-06T12:05:00Z';

describe('the link written in a text, after its lesson changed (the app reads it at each press)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('moved to a later day: it opens the room then, until two hours past its end', async () => {
    const moved = { starts_at: '2026-11-20T12:00:00Z', ends_at: '2026-11-20T12:30:00Z' };
    expect(await joinOf(moved).app('2026-11-20T11:55:00Z')).toMatchObject({ where: 'classroom' });
    expect(await joinOf(moved).app('2026-11-20T14:30:00Z')).toBeNull();
  });

  it('not moved: closed two hours after the end, however long the signature lives', async () => {
    expect(await joinOf().app('2026-11-06T14:29:59Z')).toMatchObject({ where: 'classroom' });
    expect(await joinOf().app('2026-11-06T14:30:00Z')).toBeNull();
  });

  it('given to another teacher, moved to another row or cancelled: nothing in the app', async () => {
    const other = '00000000-0000-4000-8000-0000000000b2';
    for (const gone of [
      { teacher_id: other },
      { status: 'rescheduled' },
      { status: 'cancelled_by_admin' },
    ])
      expect(await joinOf(gone).app(DURING)).toBeNull();
  });

  it('changed to Google Meet: its Meet link, for its signed-in teacher', async () => {
    const onMeet = joinOf({ meeting_mode: 'static', meeting_link: MEET });
    const target = { where: 'external', lesson_id: LESSON_ID, url: MEET };
    expect(await onMeet.app(DURING)).toEqual(target);
  });
});

describe('the same link in a browser, where nobody is known', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['in our classroom', {}],
    ['changed to Google Meet', { meeting_mode: 'static', meeting_link: MEET }],
    ['cancelled', { status: 'cancelled_by_admin' }],
  ])('%s: the classroom page behind its sign-in, never more', async (_case, over) => {
    const { browser, repo } = joinOf(over);
    expect(await browser(DURING)).toBe(PAGE);
    expect(await browser('2026-11-20T11:55:00Z')).toBe(PAGE);
    expect(repo.joinLesson).not.toHaveBeenCalled();
  });

  it('90 days past the planned end, or with no web address: nowhere', async () => {
    expect(await joinOf().browser('2027-02-04T12:30:00Z')).toBeNull();
    const { browser } = joinOf();
    vi.stubEnv('WEB_ORIGIN', ' ');
    expect(await browser(DURING)).toBeNull();
  });
});

describe('the button of the same message, as before', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('leads to where the lesson is held, until two hours after the end it was sent for', async () => {
    const onMeet = joinOf({ meeting_mode: 'static', meeting_link: MEET });
    expect(await onMeet.browser(DURING, BUTTON)).toBe(MEET);
    expect(await joinOf().browser(DURING, BUTTON)).toBe(PAGE);
    expect(await joinOf().app(DURING, { token: BUTTON })).toMatchObject({ where: 'classroom' });
    const moved = { starts_at: '2026-11-20T12:00:00Z', ends_at: '2026-11-20T12:30:00Z' };
    expect(await joinOf(moved).browser('2026-11-20T11:55:00Z', BUTTON)).toBeNull();
    expect(await joinOf(moved).app('2026-11-20T11:55:00Z', { token: BUTTON })).toBeNull();
  });
});
