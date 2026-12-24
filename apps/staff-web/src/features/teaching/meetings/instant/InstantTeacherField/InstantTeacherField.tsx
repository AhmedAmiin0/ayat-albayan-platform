import { t } from '@ab/web-kit';
import { TeacherSelect } from '@/components/TeacherSelect';
import { asChoice } from './instant-teacher.helpers';
import type { InstantTeacherFieldProps } from './InstantTeacherField.types';

/** Who teaches the students picked for a lesson right now. */
export function InstantTeacherField({ teachers, ...control }: InstantTeacherFieldProps) {
  return (
    <TeacherSelect
      {...control}
      label={t.meetings.teacher}
      required
      none={t.meetings.pickTeacher}
      teachers={teachers?.map(asChoice)}
    />
  );
}
