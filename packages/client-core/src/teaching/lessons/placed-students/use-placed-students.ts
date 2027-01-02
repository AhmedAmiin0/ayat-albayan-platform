import type { PlacedStudentView } from '@ab/schedule';
import { useQuery } from '@tanstack/react-query';
import { lessonPlaceCalls } from '../place-calls';
import type { PlacedStudentsInput } from './placed-students.types';

/** The students of the lesson and of its weekly rule; undefined until read, or while not asked. */
export function usePlacedStudents(
  { call, lesson, lessonsKey }: PlacedStudentsInput,
  isAsked: boolean,
): PlacedStudentView[] | undefined {
  const read = useQuery({
    queryKey: [...lessonsKey, 'places', lesson.id, 'students'],
    queryFn: ({ signal }) => lessonPlaceCalls(call).students({ id: lesson.id }, signal),
    enabled: isAsked,
  });
  return read.data?.students;
}

/** How many stand on the weekly rule without being on the lesson. */
export const onRuleOnly = (students: readonly PlacedStudentView[] = []): number =>
  students.filter((s) => !s.on_lesson).length;
