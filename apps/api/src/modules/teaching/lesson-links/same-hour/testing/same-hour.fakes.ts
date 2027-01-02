import { vi } from 'vitest';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';

/** SameHourLesson while the leave lessons part is off (test-only). */
export const fakeSameHour = () => ({
  follows: vi.fn<SameHourLesson['follows']>(async () => false),
  after: vi.fn<SameHourLesson['after']>(async () => null),
  linkedBefore: vi.fn<SameHourLesson['linkedBefore']>(async () => []),
  before: vi.fn<SameHourLesson['before']>(async () => new Map()),
});
