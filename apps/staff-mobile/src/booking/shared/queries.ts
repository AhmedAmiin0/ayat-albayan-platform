import { joinTeacherLists, teachersFor, type TaughtChild } from '@ab/client-core';
import { PROGRAMS, type Gender, type Program, type RouteOwner } from '@ab/catalog';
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

interface OneList extends Pick<TeachersAsked, 'program' | 'gender'> {
  child: TaughtChild;
}

const teachersQuery = (mode: RouteOwner, { program, gender, child }: OneList) => {
  const params = { program, gender: gender ?? undefined, ...teachersFor(child) };
  return {
    queryKey: [...pathKey(bookingPath(mode, '/teachers')), params],
    queryFn: () => bookingCallsOf[mode].teachers(params),
  };
};

/**
 * GET /booking/teachers (docs/10 route 12; sales: /sales/booking/teachers): the active teachers
 * who may teach all these children together (R-OPEN), one list asked per child.
 */
export function useBookingTeachers({ program, gender, students }: TeachersAsked) {
  const mode = useBookingMode();
  return useQueries({
    queries: students.map((child) => teachersQuery(mode, { program, gender, child })),
    combine: joinTeacherLists,
  });
}

/** Whether each program's list for these children holds this teacher; undefined where it failed. */
function useListed(teacherId: string, children: readonly TaughtChild[]) {
  const mode = useBookingMode();
  return useQueries({
    queries: children.flatMap((child) =>
      PROGRAMS.map((program) => teachersQuery(mode, { program, gender: null, child })),
    ),
    combine: (lists) => ({
      // A list that failed and is asked again is pending once more, yet stays fetched.
      isAnswered: lists.every(({ isFetched }) => isFetched),
      holds: lists.map(({ data }) => data?.some(({ id }) => id === teacherId)),
    }),
  });
}

/** In no list of hers, as far as they were answered. */
const isMissing = ({ isAnswered, holds }: ReturnType<typeof useListed>): boolean =>
  isAnswered && holds.includes(false) && !holds.includes(true);

interface Suggested {
  studentId: string;
  /** The teacher of the last trial or of the missed lesson. */
  teacherId: string | undefined;
}

/** Whether the girls' rule leaves out a teacher whom another page suggests for this student. */
export function useIsLeftOut({ studentId, teacherId = '' }: Suggested): boolean {
  const hers = useListed(teacherId, teacherId ? [{ id: studentId }] : []);
  // One who left the academy is missing too: only the lists for anybody tell the two apart.
  const all = useListed(teacherId, isMissing(hers) ? [{}] : []);
  return all.holds.some((isThere, i) => isThere === true && hers.holds[i] === false);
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
