import {
  askedOnceMore,
  isForGirl,
  isListEmpty,
  useForgetUnlisted,
  useTeacherList,
} from '@ab/client-core';
import { t } from '@ab/web-kit';
import { childrenOf } from '@/features/teaching/booking/draft/draft.children';
import { teacherPatch } from '@/features/teaching/booking/hint';
import { usePreselected } from '@/features/teaching/booking/steps/slots/use-preselected';
import { useTeachersForAll } from '@/features/teaching/booking/steps/slots/use-teachers-for-all';
import { hintedOption, hintOf, isLastTrials } from './teacher-step.helpers';
import type { TeacherStepProps } from './TeacherStep.types';

export function useTeacherStep({ draft, hint: asked, onChange }: TeacherStepProps) {
  const children = childrenOf(draft);
  const { program, genderPref: gender } = draft;
  const teachers = useTeachersForAll({ children, program, gender });
  const anybody = askedOnceMore(children, teachers.data);
  const forAnybody = useTeachersForAll({ children: anybody, program, gender });
  const { showsGender, note, nobody } = useTeacherList({
    ...teachers,
    isGirl: isForGirl(children, forAnybody.data),
    asked: gender,
    words: t.genderRule,
  });
  const patch = (change: Parameters<typeof teacherPatch>[1]) =>
    onChange(teacherPatch(draft, change, asked));
  useForgetUnlisted({
    id: draft.teacher?.id,
    options: teachers.data,
    forget: () => patch({ teacher: null }),
  });
  usePreselected({
    ready: teachers.data !== undefined,
    value: hintedOption(teachers.data, hintOf(draft, asked)),
    picked: draft.teacher !== null,
    pick: (teacher) => patch({ teacher }),
  });
  return {
    ...teachers,
    patch,
    showsGender,
    note,
    empty: isListEmpty(teachers.data, forAnybody) ? (nobody ?? t.booking.noTeachers) : undefined,
    isLastTrials: isLastTrials(draft, asked),
  };
}
