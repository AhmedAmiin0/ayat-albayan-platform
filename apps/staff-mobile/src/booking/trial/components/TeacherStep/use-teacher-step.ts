import { isForGirl, useTeacherList } from '@ab/client-core';
import { t, type, useTheme } from '@ab/mobile-kit';
import { useBookingTeachers } from '@/booking/shared/queries';
import type { TeacherStepProps } from './TeacherStep.types';

type Asked = Pick<TeacherStepProps, 'students' | 'program' | 'gender'>;

export function useTeacherStep({ students, program, gender }: Asked) {
  const { color } = useTheme();
  const teachers = useBookingTeachers({ students, program, gender });
  const { showsGender, note, nobody } = useTeacherList({
    ...teachers,
    isGirl: isForGirl(students),
    asked: gender,
    words: t.genderRule,
  });
  const hers = teachers.data?.some((card) => card.current_man);
  return {
    ...teachers,
    small: { fontFamily: type.ui[500], fontSize: type.size.sm, color: color.ink2 },
    showsGender,
    note: [note, hers && t.genderRule.hersNote].filter(Boolean).join(' '),
    empty: teachers.data?.length === 0 ? (nobody ?? t.booking.noTeachers) : undefined,
  };
}
