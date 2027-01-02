import { t } from '@ab/web-kit';
import { EverybodyNote } from '@/features/teaching/schedule/places/EverybodyNote';
import type { MoveHeadProps } from './MoveHead.types';

/** The title of the move, and whom it concerns. */
export function MoveHead({ lesson }: MoveHeadProps) {
  return (
    <>
      <h3 className="font-display text-h4 font-bold">{t.lessons.rescheduleTitle}</h3>
      <EverybodyNote kind="move" students={lesson.students} placed={lesson} />
    </>
  );
}
