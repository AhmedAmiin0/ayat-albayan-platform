// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { isThreadLive, joinedIn, joinTracker, threadLive } from './thread-live.store';
import { useThreadLive } from './use-thread-live';

const ref = (studentId: string) => ({ audience: 'portal', studentId }) as const;
const joined = (studentId: string) => joinedIn(threadLive.getState(), ref(studentId));

it('counts each joined socket of a thread once, whatever it repeats', () => {
  const [chat, sheet] = [joinTracker(ref('s1')), joinTracker(ref('s1'))];
  chat(false);
  expect(joined('s1')).toBe(0);
  chat(true);
  chat(true);
  sheet(true);
  expect([joined('s1'), joined('s2')]).toEqual([2, 0]);
  sheet(false);
  sheet(false);
  expect(joined('s1')).toBe(1);
  chat(false);
  expect(joined('s1')).toBe(0);
});

it('a read beside the thread is told when its socket joins and drops', () => {
  const track = joinTracker(ref('s3'));
  const tell = (live: boolean) =>
    act(() => {
      track(live);
    });
  const { result } = renderHook(() => useThreadLive(ref('s3')));
  expect(result.current).toBe(false);
  tell(true);
  expect(result.current).toBe(true);
  tell(false);
  expect(result.current).toBe(false);
});

it('a push asks without rendering: only that thread, for that reader, while it is joined', () => {
  const sheet = joinTracker(ref('s4'));
  expect(isThreadLive(ref('s4'))).toBe(false);
  sheet(true);
  expect(isThreadLive(ref('s4'))).toBe(true);
  expect(isThreadLive(ref('s5'))).toBe(false);
  expect(isThreadLive({ audience: 'teacher', studentId: 's4' })).toBe(false);
  sheet(false);
  expect(isThreadLive(ref('s4'))).toBe(false);
});
