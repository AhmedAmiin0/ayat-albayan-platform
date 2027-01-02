import { vi } from 'vitest';
import {
  PushedBefore,
  type PushedBeforeRepo,
} from '@/modules/messaging/messaging-jobs/pushed-before';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';

interface Heard {
  /** Lesson to those it took the place of at the same hour; none while the part is off. */
  before?: [string, string[]][];
  /** The keys that already have a bell row. */
  told?: readonly string[];
}

export function fakePushedBefore({ before = [], told: keys = [] }: Heard = {}) {
  const told = vi.fn(async (_keys: readonly string[]) => new Set(keys));
  const sameHour = { before: vi.fn(async (_ids: readonly string[]) => new Map(before)) };
  const pushed = new PushedBefore(
    { told } as unknown as PushedBeforeRepo,
    sameHour as unknown as SameHourLesson,
  );
  return { pushed, told, sameHour };
}
