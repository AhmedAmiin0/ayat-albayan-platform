import type { Tone } from '@ab/money';
import type { ChipLesson } from './LessonChip';

// Literal class strings so Tailwind's scanner sees them (docs/07 §6 status chip tones).
export const INK: Record<Tone, string> = {
  ok: 'text-ok',
  act: 'text-act',
  bad: 'text-danger',
  neutral: 'text-ink-3',
};

export const hasClash = (lesson: Pick<ChipLesson, 'conflicts'>): boolean =>
  (lesson.conflicts?.length ?? 0) > 0;

export const hasUnpaid = (lesson: Pick<ChipLesson, 'students'>): boolean =>
  lesson.students.some((s) => s.unpaid);
