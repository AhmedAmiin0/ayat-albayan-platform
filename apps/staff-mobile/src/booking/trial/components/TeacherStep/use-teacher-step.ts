import { askedOnceMore, useStepTeachers } from '@ab/client-core';
import { t, type, useTheme } from '@ab/mobile-kit';
import { useBookingTeachers } from '@/booking/shared/queries';
import type { TeacherStepProps } from './TeacherStep.types';

type Asked = Pick<TeacherStepProps, 'students' | 'program' | 'gender'>;

export function useTeacherStep({ students, program, gender }: Asked) {
  const { color } = useTheme();
  const teachers = useBookingTeachers({ students, program, gender });
  const anybody = askedOnceMore({ data: teachers.data });
  const forAnybody = useBookingTeachers({ students: anybody, program, gender });
  const step = useStepTeachers({
    ...{ teachers, forAnybody, asked: gender },
    ...{ words: t.genderRule, none: t.booking.noTeachers },
  });
  const hers = teachers.data?.some((card) => card.current_man);
  return {
    ...step,
    small: { fontFamily: type.ui[500], fontSize: type.size.sm, color: color.ink2 },
    note: [step.note, hers && t.genderRule.hersNote].filter(Boolean).join(' '),
  };
}
