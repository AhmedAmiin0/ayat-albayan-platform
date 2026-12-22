// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CardRealtimeLike } from '../../../messaging/channels/lesson-live/card-live/card-live.types';
import { useLessonReopened } from '../use-lesson-reopened';

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const OTHER = 'b2222222-2222-4222-8222-222222222222';

function fakeRealtime() {
  let push: ((payload?: unknown) => void) | null = null;
  const channel = {
    on: (_t: string, _f: unknown, cb: (payload?: unknown) => void) => {
      push = cb;
      return channel;
    },
    subscribe: () => channel,
  };
  const realtime = {
    channel: vi.fn(() => channel),
    removeChannel: vi.fn(async () => 'ok'),
  };
  const insert = (card: object) =>
    act(() => push?.({ eventType: 'INSERT', new: { kind: 'card', card } }));
  return { realtime: realtime as unknown as CardRealtimeLike, raw: realtime, insert };
}

describe('useLessonReopened: the ended screen learns of a reopen over Realtime, no polling', () => {
  it('turns true when this lesson’s reopened card arrives', () => {
    const f = fakeRealtime();
    const { result } = renderHook(() => useLessonReopened(f.realtime, LESSON));
    expect(result.current).toBe(false);
    f.insert({ type: 'lesson_ended', lesson_id: LESSON, minutes: 3 });
    f.insert({ type: 'lesson_reopened', lesson_id: OTHER, reopen_id: OTHER });
    expect(result.current).toBe(false);
    f.insert({ type: 'lesson_reopened', lesson_id: LESSON, reopen_id: OTHER });
    expect(result.current).toBe(true);
  });

  it('listens only while asked to, and leaves the channel on unmount', () => {
    const f = fakeRealtime();
    renderHook(() => useLessonReopened(f.realtime, null));
    expect(f.raw.channel).not.toHaveBeenCalled();
    const { unmount } = renderHook(() => useLessonReopened(f.realtime, LESSON));
    unmount();
    expect(f.raw.removeChannel).toHaveBeenCalledTimes(1);
  });
});
