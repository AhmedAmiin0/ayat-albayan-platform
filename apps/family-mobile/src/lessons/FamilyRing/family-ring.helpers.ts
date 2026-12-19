import { lessonWait } from '@ab/client-core';
import { teacherText } from '@/lessons/lesson-text';
import type { FamilyRingProps } from './FamilyRing.types';

/** The ring follows the card's own join rule: only where «join» shows (docs/79 §2). */
export const familyRingOf = ({ lesson, now }: FamilyRingProps) => ({
  open: lessonWait(lesson, now) === null,
  name: teacherText(lesson.teacher),
});
