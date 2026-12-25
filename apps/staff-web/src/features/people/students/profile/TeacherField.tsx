import { stillListed } from '@ab/client-core';
import type { Gender } from '@ab/catalog';
import { t, teacherLabel } from '@ab/web-kit';
import { TeacherSelect } from '@/components/TeacherSelect';
import { useTeachersFor } from '@/features/people/students/use-teachers-for';

interface TeacherFieldProps {
  value: string;
  onChange: (id: string) => void;
  /** The student's, as picked in the same form. */
  gender: Gender | '';
}

export function TeacherField({ value, onChange, gender }: TeacherFieldProps) {
  const { data } = useTeachersFor({ gender });
  return (
    <TeacherSelect
      label={t.students.teacher}
      none={t.students.noTeacher}
      teachers={data?.map((option) => ({ ...option, name: teacherLabel(option) }))}
      studentGender={gender}
      value={stillListed(value, data)}
      onChange={onChange}
    />
  );
}
