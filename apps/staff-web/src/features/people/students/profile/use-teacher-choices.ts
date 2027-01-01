import {
  stillListed,
  teacherFieldHint,
  teacherListKind,
  teacherWithTag,
  type ListedCard,
  type TaughtChild,
} from '@ab/client-core';
import type { Gender } from '@ab/catalog';
import type { StudentProfile } from '@ab/shared';
import { t, teacherLabel } from '@ab/web-kit';
import { useTeachersFor } from '@/features/people/students/use-teachers-for';

type OnFile = Pick<StudentProfile, 'id' | 'gender' | 'teacher_id'>;

/**
 * The child on file is asked by its id, until the form gives it another gender. Where the file
 * names none the id goes along: who teaches her today stays hers (R-OPEN-01).
 */
function askedChild({ id, gender }: OnFile, chosen: Gender | ''): TaughtChild {
  if (chosen === (gender ?? '')) return { id };
  return gender || !chosen ? { gender: chosen } : { id, named: chosen };
}

/** A man the rule leaves out is still in the file: not «no teacher yet», a woman is missing. */
function nobodyYet({ teacher_id }: OnFile, cards: readonly ListedCard[] | undefined): string {
  const isMissing = cards?.every(({ id }) => id !== teacher_id) === true;
  const isLeftOut = teacher_id !== null && isMissing && teacherListKind(cards) === 'women_only';
  return isLeftOut ? t.genderRule.chooseWoman : t.students.noTeacher;
}

/** Who may teach this student with the gender chosen in the form, and the field's line (R-OPEN). */
export function useTeacherChoices(student: OnFile, chosen: Gender | '') {
  const { data } = useTeachersFor(askedChild(student, chosen));
  const words = t.genderRule;
  const choices = (data ?? []).map((card) => ({
    value: card.id,
    label: teacherWithTag({ name: teacherLabel(card), card, words }),
  }));
  // A pick the list leaves out gives way to the teacher on file, whom only a person takes off.
  const sent = (picked: string) =>
    picked && (stillListed(picked, data) || (student.teacher_id ?? ''));
  return {
    options: [{ value: '', label: nobodyYet(student, data) }, ...choices],
    hint: teacherFieldHint(data, words, chosen || null),
    sent,
    shown: (picked: string) => stillListed(sent(picked), data),
  };
}
