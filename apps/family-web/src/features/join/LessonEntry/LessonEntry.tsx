import { FamilyLessonPage } from '@/features/recordings';
import { LessonJoinPage } from '@/features/join/LessonJoinPage';
import type { Props } from './LessonEntry.types';

/** A join link names no student (docs/71 Part 3); a sent lesson's link always does. */
export function LessonEntry({ lessonId, studentId }: Props) {
  if (!studentId) return <LessonJoinPage lessonId={lessonId} />;
  return <FamilyLessonPage lessonId={lessonId} studentId={studentId} />;
}
