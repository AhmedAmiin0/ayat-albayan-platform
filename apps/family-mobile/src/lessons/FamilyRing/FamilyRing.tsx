import { LessonRing } from '@ab/mobile-kit';
import type { FamilyRingProps } from './FamilyRing.types';
import { familyRingOf } from './family-ring.helpers';

/** The family rings the lesson's teacher who has not come in (docs/79 §3: the lesson card). */
export function FamilyRing(props: FamilyRingProps) {
  const { open, name } = familyRingOf(props);
  if (!open) return null;
  return (
    <LessonRing side="family" lessonId={props.lesson.id} studentId={props.student.id} name={name} />
  );
}
