import { useForgetUnlisted } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import type { Gender } from '@ab/catalog';
import { t, teacherLabel } from '@ab/web-kit';
import { TeacherSelect } from '@/components/TeacherSelect';
import { teachersForQuery } from '@/features/people/students/api';

interface TeacherFieldProps {
  value: string;
  onChange: (id: string) => void;
  /** The student's, as picked in the same form. */
  gender: Gender | '';
}

export function TeacherField({ value, onChange, gender }: TeacherFieldProps) {
  const { data } = useQuery(teachersForQuery({ gender }));
  useForgetUnlisted({ id: value || undefined, options: data, forget: () => onChange('') });
  return (
    <TeacherSelect
      label={t.students.teacher}
      none={t.students.noTeacher}
      teachers={data?.map((option) => ({ ...option, name: teacherLabel(option) }))}
      studentGender={gender}
      value={value}
      onChange={onChange}
    />
  );
}
