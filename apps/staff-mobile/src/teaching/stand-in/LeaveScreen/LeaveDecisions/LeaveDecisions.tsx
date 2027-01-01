import { Button, EmptyState, Notice, t } from '@ab/mobile-kit';
import { LessonDecision } from '@/teaching/stand-in/LeaveScreen/LessonDecision';
import type { LeaveDecisionsProps } from './LeaveDecisions.types';
import { useLeaveDecisions } from './use-leave-decisions';

/** One lesson at a time; the one on screen changes only by the person's own step. */
export function LeaveDecisions(props: LeaveDecisionsProps) {
  const s = useLeaveDecisions(props);
  return (
    <>
      {s.message === null ? null : <Notice message={s.message} />}
      {s.row === null ? null : (
        <LessonDecision
          key={s.row.lesson.id}
          timeOffId={props.timeOffId}
          row={s.row}
          place={s.place}
          onSaved={s.onSaved}
          onLost={s.onLost}
          onSkip={s.onSkip}
        />
      )}
      {s.row === null && s.onSkip !== null ? (
        <Button variant="secondary" label={t.hr.phone.lessons.skip} onPress={s.onSkip} />
      ) : null}
      {s.finished ? <EmptyState title={t.hr.phone.lessons.allDecided} /> : null}
    </>
  );
}
