import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lessonWhenAt } from '@ab/shared';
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
  target,
  windowOf,
} from './chat-lesson-bar.fixtures';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const L = t.portal.lessonLive;

function show(window: object) {
  mockApi.answer('GET', RUNNING_PATH, IDLE);
  mockApi.answer('GET', WINDOW_PATH, window);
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

describe('the family chat’s call button (docs/72 Part 7 item 3)', () => {
  it('before the window: disabled, with the next lesson’s time on the family clock', async () => {
    show(windowOf());
    const when = lessonWhenAt(new Date('2026-12-17T18:00:00.000Z'), {
      tz: 'Africa/Cairo',
      cycle: '12',
      locale: 'ar',
    });
    const button = await screen.findByRole('button', { name: L.nextAt.replace('{when}', when) });
    expect(button).toHaveProperty('disabled', true);
    expect(screen.getByText(L.opensNote)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
    expect(mockApi.reads()).not.toContainEqual({ method: 'GET', path: TARGET_PATH });
  });

  it('inside the window: «ادخل الحلقة» to the lesson’s way in', async () => {
    show(windowOf({ opens_at: '2026-12-17T16:00:00.000Z', state: 'open' }));
    const join = await screen.findByRole('link', { name: new RegExp(`^${t.portal.join}`) });
    expect(join.getAttribute('href')).toBe(MEET);
  });

  it('no lesson ahead: disabled, saying so', async () => {
    show({ next: null, server_now: SERVER_NOW });
    const button = await screen.findByRole('button', { name: L.noLesson });
    expect(button).toHaveProperty('disabled', true);
    expect(screen.queryByText(L.opensNote)).toBeNull();
  });

  it('while the window loads: nothing yet', () => {
    mockApi.answer('GET', RUNNING_PATH, IDLE);
    mockApi.onRead(() => new Promise(() => undefined));
    renderAt(<ChatLessonBar student={kid({ id: STUDENT })} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
