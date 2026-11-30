import type { TeacherForm } from '@/features/people/teachers/form/teacher-form';

type Program = TeacherForm['programs'][number];

/** The programs with `program` added when ticked, or removed when unticked. */
export const toggledPrograms = (programs: readonly Program[], program: Program, on: boolean) =>
  on ? [...programs, program] : programs.filter((p) => p !== program);
