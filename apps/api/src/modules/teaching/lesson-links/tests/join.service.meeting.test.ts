import { staffMeetingLinkPath, teacherJoinTargetSchema } from '@ab/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { joinOf, ORIGIN } from './teacher-join.test-util';

const TOKEN = 'Ab_-0123456789012345678901234567890123456789'.slice(0, 43);
const ID = '33333333-3333-4333-8333-333333333333';
const segmentOf = (key: string) => staffMeetingLinkPath(key).slice('/join/'.length);
const NOW = '2026-11-06T12:00:00Z';

describe.each([
  ['its id: the room behind the staff sign-in', ID, `${ORIGIN}/meeting/${ID}`],
  ['a personal token: the page the /m/ link opens', TOKEN, `${ORIGIN}/m/${TOKEN}`],
])('a staff member’s meeting link on /join/ by %s', (_by, key, page) => {
  afterEach(() => vi.unstubAllEnvs());

  it('a browser goes on to that page', async () => {
    const { browser, repo } = joinOf();
    expect(await browser(NOW, segmentOf(key))).toBe(page);
    expect(repo.joinLesson).not.toHaveBeenCalled();
  });

  it('an installed app that knows no meetings is told to open that page', async () => {
    const target = await joinOf().app(NOW, { token: segmentOf(key) });
    expect(target).toMatchObject({ where: 'external', url: page });
    expect(teacherJoinTargetSchema.safeParse(target).success).toBe(true);
  });

  it('only for our own web address', async () => {
    const { browser } = joinOf();
    vi.stubEnv('WEB_ORIGIN', ' ');
    expect(await browser(NOW, segmentOf(key))).toBeNull();
  });
});

describe('what is no meeting link', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    'evil.example.meeting',
    `${TOKEN}a.meeting`,
    `${TOKEN.slice(1)}@.meeting`,
    `${ID}/../x.meeting`,
  ])('%s leads nowhere', async (bad) => {
    const { browser, app } = joinOf();
    expect(await browser(NOW, bad)).toBeNull();
    expect(await app(NOW, { token: bad })).toBeNull();
  });
});
