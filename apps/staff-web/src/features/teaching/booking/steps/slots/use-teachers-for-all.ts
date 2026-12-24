import { joinTeacherLists, type TaughtChild } from '@ab/client-core';
import type { Gender, Program } from '@ab/catalog';
import { useQueries } from '@tanstack/react-query';
import { bookingTeachersQuery } from '@/features/teaching/booking/api';
import { useBookingMode } from '@/features/teaching/booking/mode';

interface Asked {
  children: readonly TaughtChild[];
  program: Program;
  gender: Gender | null;
}

/** The teachers who may teach all these children together (R-OPEN), one list asked per child. */
export function useTeachersForAll({ children, program, gender }: Asked) {
  const mode = useBookingMode();
  return useQueries({
    queries: children.map((child) => bookingTeachersQuery({ program, gender, child }, mode)),
    combine: joinTeacherLists,
  });
}
