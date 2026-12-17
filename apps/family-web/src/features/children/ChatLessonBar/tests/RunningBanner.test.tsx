import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { kid } from '@ab/web-kit/testing';
import { renderAt } from '@/test/render-at';
import { ChatLessonBar } from '@/features/children/ChatLessonBar';
import { mockCall } from '@ab/testing/mock-call';
import {
  IDLE,
  MEET,
  RUNNING_PATH,
  SERVER_NOW,
  STUDENT,
  TARGET_PATH,
  WINDOW_PATH,
  running,
  target,
  windowOf,
} from './chat-lesson-bar.fixtures';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const L = t.portal.lessonLive;

function show(read: object) {
  mockApi.answer('GET', RUNNING_PATH, read);
  mockApi.answer('GET', WINDOW_PATH, windowOf());
  mockApi.answer('GET', TARGET_PATH, target());
  renderAt(<ChatLessonBar student={kid({ id: STUDENT })} />);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(SERVER_NOW));
});

afterEach(() => {
  vi.useRealTimers();
  mockApi.reset();
});

describe('the running lesson in the family chat (docs/72 Part 7 item 4)', () => {
  it('«الحلقة جارية الآن», its elapsed minutes and end on the family clock, and «انضم»', async () => {
    show(running());
    const banner = await screen.findByRole('region', { name: t.portal.now });
    expect(screen.getByRole('timer').textContent).toBe(
      t.portal.app.live.since.other.replace('{n}', '12'),
    );
    expect(banner.textContent).toContain(L.endsAt.replace('{time}', '6:30 م'));
    const join = await screen.findByRole('link', { name: new RegExp(`^${L.join}`) });
    expect(join.getAttribute('href')).toBe(MEET);
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: TARGET_PATH });
  });

  it('already inside: «عودة إلى الحلقة»', async () => {
    show(running({ inside: true }));
    expect(await screen.findByRole('link', { name: new RegExp(`^${L.back}`) })).toBeTruthy();
  });

  it('just started: «بدأت الآن»', async () => {
    show(running({ started_at: SERVER_NOW }));
    expect((await screen.findByRole('timer')).textContent).toBe(t.portal.app.live.justNow);
  });

  it('nothing running: no banner, the call button instead', async () => {
    show(IDLE);
    expect(await screen.findByRole('button', { name: /الحلقة القادمة/ })).toBeTruthy();
    expect(screen.queryByRole('region', { name: t.portal.now })).toBeNull();
  });
});
