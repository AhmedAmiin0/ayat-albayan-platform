import { askedOnceMore, isForGirl } from '@ab/client-core';
import { useTeachersForAll } from '@/features/teaching/booking';
import type { InstantDraft } from './instant-form';

/** Another student may leave the picked teacher out: then nobody is picked. */
const pickedIn = (teachers: readonly { id: string }[] | undefined, id: string): string =>
  teachers?.some((x) => x.id === id) ? id : '';

/**
 * The teachers who may teach these students together, absent before a student is picked. A picked
 * student comes without its gender: an empty list is asked about once more (R-OPEN).
 */
export function useInstantTeachers({ students, teacherId }: InstantDraft) {
  const program = students[0]?.program;
  const wanted = { program: program ?? 'quran', gender: null } as const;
  const { data } = useTeachersForAll({ ...wanted, children: students });
  const teachers = program ? data : undefined;
  const anybody = askedOnceMore(students, { data: teachers, asked: null });
  const forAnybody = useTeachersForAll({ ...wanted, children: anybody });
  const isGirl = isForGirl(students, forAnybody.data);
  return {
    teachers,
    studentGender: isGirl ? ('female' as const) : null,
    teacherId: pickedIn(teachers, teacherId),
  };
}
