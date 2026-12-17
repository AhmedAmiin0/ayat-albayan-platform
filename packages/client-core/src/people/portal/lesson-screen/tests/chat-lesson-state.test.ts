import { describe, expect, it } from 'vitest';
import { chatLessonState } from '../chat-lesson-state';
import { aRunningRead } from './lesson-screen.builder';

const window = (opensAt: string) => ({
  next: {
    lesson_id: '22222222-2222-4222-8222-222222222222',
    starts_at: '2026-12-17T18:00:00.000Z',
    ends_at: '2026-12-17T18:30:00.000Z',
    opens_at: opensAt,
    closes_at: '2026-12-17T18:30:00.000Z',
    state: 'early' as const,
  },
  server_now: '2026-12-17T16:20:00.000Z',
});

describe('the family chat’s lesson bar (docs/72 Part 7 items 3 and 4)', () => {
  it('both reads loading: no banner, the button loading', () => {
    const now = new Date('2026-12-17T16:20:00.000Z');
    expect(chatLessonState({ running: undefined, window: undefined, now })).toEqual({
      view: null,
      button: { kind: 'loading' },
    });
  });

  it('a live room: the banner counts on from the read as the screen ticks', () => {
    const running = aRunningRead().startedMinutesAgo(10).build();
    const now = new Date('2026-12-17T16:22:00.000Z');
    const state = chatLessonState({ running, window: window('2026-12-17T17:45:00.000Z'), now });
    expect(state.view?.minutes).toBe(12);
  });

  it('the button opens by itself when the tick reaches the window, with no new read', () => {
    const read = window('2026-12-17T16:25:00.000Z');
    const before = chatLessonState({
      running: undefined,
      window: read,
      now: new Date('2026-12-17T16:24:59.000Z'),
    });
    const after = chatLessonState({
      running: undefined,
      window: read,
      now: new Date('2026-12-17T16:25:00.000Z'),
    });
    expect(before.button.kind).toBe('disabled');
    expect(after.button.kind).toBe('enabled');
  });
});
