import { nobodyPicked } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { TeacherSelect } from '@/components/TeacherSelect';
import type { SalesTeacherFieldProps } from './SalesTeacherField.types';

/** «none» only while nothing is set: leaving it sends no teacherId and never removes a teacher. */
export function SalesTeacherField({ pick }: SalesTeacherFieldProps) {
  const nobody = nobodyPicked(pick.teachers, {
    words: t.genderRule,
    none: t.salesMoney.teacherNone,
  });
  return (
    <TeacherSelect
      label={t.salesMoney.teacher}
      hint={t.salesMoney.teacherHint}
      teachers={pick.teachers}
      none={pick.teacherId === '' ? nobody : undefined}
      value={pick.teacherId}
      onChange={pick.setTeacher}
    />
  );
}
