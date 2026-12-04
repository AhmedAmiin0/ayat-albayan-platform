import { View } from 'react-native';
import { SheetLeave } from '@/classroom';
import { t } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { DetailsAbout } from '@/calendar/details/DetailsAbout';
import { DetailsHead } from '@/calendar/details/DetailsHead';
import { DetailsStudents } from '@/calendar/details/DetailsStudents';
import { DetailsWhen } from '@/calendar/details/DetailsWhen';
import type { DetailsLesson } from '@/calendar/details/details-text';
import type { DetailsBodyProps } from '@/calendar/details/LessonDetailsSheet/LessonDetailsSheet.types';

export function DetailsBody<L extends DetailsLesson>(props: DetailsBodyProps<L>) {
  const { lesson, role, onClose, actions } = props;
  return (
    <>
      <DetailsHead lesson={lesson} />
      {/* Actions right under the status: in view without scrolling a group lesson. */}
      {/* Joining closes this sheet before the room opens (Android's Modal). */}
      {actions ? (
        <SheetLeave value={onClose}>
          <View style={{ gap: 8 }}>{actions(lesson)}</View>
        </SheetLeave>
      ) : null}
      {props.readOnly ? <Note>{t.lessons.sheet.readOnly}</Note> : null}
      <DetailsWhen lesson={lesson} />
      <DetailsStudents
        lesson={lesson}
        role={role}
        onLeave={onClose}
        hereStudentId={props.hereStudentId}
        onReport={props.onReport}
      />
      <DetailsAbout lesson={lesson} role={role} />
    </>
  );
}
