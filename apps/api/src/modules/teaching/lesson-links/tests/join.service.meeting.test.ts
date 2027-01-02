import { staffMeetingLinkPath, teacherJoinTargetSchema } from '@ab/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { joinOf, ORIGIN } from './teacher-join.test-util';

const TOKEN = 'Ab_-0123456789012345678901234567890123456789'.slice(0, 43);
const LINK = staffMeetingLinkPath(TOKEN).slice('/join/'.length);
const PAGE = `${ORIGIN}/m/${TOKEN}`;
const NOW = '2026-11-06T12:00:00Z';

describe('a staff member’s meeting link on /join/', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('a browser goes on to the meeting’s own page, as the /m/ link opens it', async () => {
    const { browser, repo } = joinOf();
    expect(await browser(NOW, LINK)).toBe(PAGE);
    expect(repo.joinLesson).not.toHaveBeenCalled();
  });

  it('an installed app that knows no meetings is told to open that page', async () => {
    const target = await joinOf().app(NOW, { token: LINK });
    expect(target).toMatchObject({ where: 'external', url: PAGE });
    expect(teacherJoinTargetSchema.safeParse(target).success).toBe(true);
  });

  it('only a token of its exact shape leaves, and only for our own web address', async () => {
    const { browser, app } = joinOf();
    for (const bad of ['evil.example.meeting', `${TOKEN}a.meeting`, `${TOKEN.slice(1)}@.meeting`]) {
      expect(await browser(NOW, bad)).toBeNull();
      expect(await app(NOW, { token: bad })).toBeNull();
    }
    vi.stubEnv('WEB_ORIGIN', ' ');
    expect(await browser(NOW, LINK)).toBeNull();
  });
});
