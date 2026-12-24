import { teacherFieldHint, teacherWithTag } from '@ab/client-core';
import type { StudentProfile } from '@ab/shared';
import { t, teacherLabel } from '@ab/web-kit';
import { useQuery } from '@tanstack/react-query';
import { teachersForQuery } from '@/features/people/students/api';

/** The teachers who may teach this student, and the line under the field (R-OPEN). */
export function useTeacherChoices({ id, gender }: Pick<StudentProfile, 'id' | 'gender'>) {
  const { data } = useQuery(teachersForQuery({ id }));
  const words = t.genderRule;
  const choices = (data ?? []).map((card) => ({
    value: card.id,
    label: teacherWithTag({ name: teacherLabel(card), card, words }),
  }));
  return {
    options: [{ value: '', label: t.students.noTeacher }, ...choices],
    hint: teacherFieldHint(data, words, gender),
  };
}
