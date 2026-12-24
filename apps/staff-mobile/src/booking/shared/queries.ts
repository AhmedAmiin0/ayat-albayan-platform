import { joinTeacherLists, teachersFor, type TaughtChild } from '@ab/client-core';
import type { Gender, Program } from '@ab/catalog';
import { useQueries, useQuery } from '@tanstack/react-query';
import { pathKey } from '@ab/mobile-kit';
import { bookingCallsOf } from './booking-calls';
import { bookingPath, useBookingMode } from './booking-mode';

interface TeachersAsked {
  program: Program;
  gender: Gender | null;
  /** Who is to be taught; nothing is asked without one. */
  students: readonly TaughtChild[];
}

/**
 * GET /booking/teachers (docs/10 route 12; sales: /sales/booking/teachers): the active teachers
 * who may teach all these children together (R-OPEN), one list asked per child.
 */
export function useBookingTeachers({ program, gender, students }: TeachersAsked) {
  const mode = useBookingMode();
  return useQueries({
    queries: students.map((child) => {
      const params = { program, gender: gender ?? undefined, ...teachersFor(child) };
      return {
        queryKey: [...pathKey(bookingPath(mode, '/teachers')), params],
        queryFn: () => bookingCallsOf[mode].teachers(params),
      };
    }),
    combine: joinTeacherLists,
  });
}

interface Suggested {
  program: Program;
  studentId: string;
  /** The teacher of the last trial or of the missed lesson. */
  teacherId: string | undefined;
}

/** Whether the girls' rule leaves out a teacher whom another page suggests for this student. */
export function useIsLeftOut({ program, studentId, teacherId }: Suggested): boolean {
  const asked = { program, gender: null };
  const isIn = (cards: readonly { id: string }[] = []) => cards.some(({ id }) => id === teacherId);
  const fits = useBookingTeachers({ ...asked, students: teacherId ? [{ id: studentId }] : [] });
  const isMissing = teacherId !== undefined && fits.data !== undefined && !isIn(fits.data);
  // A teacher of another program is missing too: only the list for everybody tells them apart.
  const all = useBookingTeachers({ ...asked, students: isMissing ? [{}] : [] });
  return isIn(all.data);
}

interface SlotsParams {
  teacherId: string;
  from: string;
  to: string;
  durationMin: number;
  /** These students' lessons of excludeCourse are not busy because they move. */
  studentIds?: string;
  excludeCourse?: string;
  /** A new trial date: the upcoming trial it moves is not busy. */
  excludeLessonId?: string;
}

/** GET /booking/slots (docs/10 route 13; sales: /sales/booking/slots): candidate starts, each with its clashes ([] = free). */
export function useSlots(params: SlotsParams) {
  const mode = useBookingMode();
  return useQuery({
    queryKey: [...pathKey(bookingPath(mode, '/slots')), params],
    queryFn: () => bookingCallsOf[mode].slots(params),
  });
}
