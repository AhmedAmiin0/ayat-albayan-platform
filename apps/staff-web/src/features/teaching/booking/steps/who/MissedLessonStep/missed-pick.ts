import { DURATIONS } from '@ab/catalog';
import type { MakeupCandidate } from '@/features/teaching/booking/draft/contract';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';

/** A pick's patch: the missed lesson, its length, and no teacher or slot of the old pick. */
export function pickPatch(c: MakeupCandidate, current: BookingDraft['teacher']) {
  const durationMin = DURATIONS.find((d) => d === c.duration_min);
  return {
    missed: {
      lessonId: c.lesson_id,
      startsAt: c.starts_at,
      teacherId: c.teacher.id,
      durationMin: durationMin ?? 45,
    },
    ...(durationMin ? { durationMin } : {}),
    ...(current && current.id !== c.teacher.id ? { teacher: null } : {}),
    startsAt: null,
  };
}

export const lacks = (list: readonly MakeupCandidate[], id: string): boolean =>
  list.length > 0 && !list.some((c) => c.lesson_id === id);
