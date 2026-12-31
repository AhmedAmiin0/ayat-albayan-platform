import { expect, it } from 'vitest';
import { joinedIn, joinTracker, threadLive } from './thread-live.store';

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
