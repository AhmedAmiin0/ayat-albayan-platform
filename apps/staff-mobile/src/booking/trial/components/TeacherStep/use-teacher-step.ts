import {
  askedOnceMore,
  bothAnswers,
  isForGirl,
  isListEmpty,
  useTeacherList,
} from '@ab/client-core';
import { t, type, useTheme } from '@ab/mobile-kit';
import { useBookingTeachers } from '@/booking/shared/queries';
import type { TeacherStepProps } from './TeacherStep.types';

type Asked = Pick<TeacherStepProps, 'students' | 'program' | 'gender'>;

export function useTeacherStep({ students, program, gender }: Asked) {
  const { color } = useTheme();
  const teachers = useBookingTeachers({ students, program, gender });
  const anybody = askedOnceMore(students, { data: teachers.data, asked: gender });
  const forAnybody = useBookingTeachers({ students: anybody, program, gender });
  // Until the second question is answered an empty list may be a girl's: no gender to choose yet.
  const answer = bothAnswers(teachers, forAnybody);
  const { showsGender, note, nobody } = useTeacherList({
    ...answer,
    isGirl: isForGirl(students, forAnybody.data),
    asked: gender,
    words: t.genderRule,
  });
  const hers = teachers.data?.some((card) => card.current_man);
  return {
    ...answer,
    small: { fontFamily: type.ui[500], fontSize: type.size.sm, color: color.ink2 },
    showsGender,
    note: [note, hers && t.genderRule.hersNote].filter(Boolean).join(' '),
    empty: isListEmpty(teachers.data, forAnybody.data)
      ? (nobody ?? t.booking.noTeachers)
      : undefined,
  };
}
