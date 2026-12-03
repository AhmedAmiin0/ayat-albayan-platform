import { isRunningLesson } from '@ab/shared';
import { LessonDetailsSheet } from '@/calendar';
import { JoinClassroomButton } from '@/classroom';
import { t } from '@ab/mobile-kit';
import { Note } from '@/more';
import { SalesLessonActions } from '@/sales/sales/lesson-actions/SalesLessonActions';
import { SalesRescheduleSheet } from '@/sales/sales/lesson-actions/SalesRescheduleSheet';
import type { SalesLessonSheetProps } from './SalesLessonSheet.types';
import { useSalesLessonSheet } from './use-sales-lesson-sheet';

/** Sales lesson details (docs/16 rows 37, 37b); never a series, an outcome or a report. */
export function SalesLessonSheet(props: SalesLessonSheetProps) {
  const s = useSalesLessonSheet(props);
  return (
    <LessonDetailsSheet
      lesson={s.shown}
      role="sales"
      onClose={props.onClose}
      readOnly={s.readOnly}
      hereStudentId={props.studentId}
      actions={(l) => (
        <>
          {isRunningLesson(l, s.now) ? <JoinClassroomButton lesson={l} /> : null}
          {s.justConfirmed ? <Note>{t.sales.lessonActions.confirmed}</Note> : null}
          <SalesLessonActions
            lesson={l}
            onReschedule={s.setMoving}
            onConfirmed={s.confirmable ? () => s.setConfirmedId(l.id) : undefined}
          />
        </>
      )}
      sheets={<SalesRescheduleSheet lesson={s.moving} onClose={s.closeMove} onDone={s.moved} />}
    />
  );
}
