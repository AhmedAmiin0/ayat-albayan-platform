import { teacherFieldHint } from '@ab/client-core';
import { t } from '@ab/web-kit';
import type { TeacherSelectProps } from './TeacherSelect.types';

type Asked = Pick<TeacherSelectProps, 'teachers' | 'studentGender' | 'hint'>;

/** The page's own line, then who may teach a girl. */
export function selectHint({ teachers, studentGender, hint }: Asked): string | undefined {
  const rule = teacherFieldHint(teachers, t.genderRule, studentGender || null);
  return [hint, rule].filter(Boolean).join(' ') || undefined;
}
