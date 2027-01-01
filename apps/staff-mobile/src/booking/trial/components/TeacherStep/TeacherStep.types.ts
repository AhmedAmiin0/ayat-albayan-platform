import type { TaughtChild } from '@ab/client-core';
import type { Gender, Program } from '@ab/catalog';
import type { BookingTeacherOption } from '@ab/schedule';

export interface TeacherFilter {
  program: Program;
  gender: Gender | null;
}

export interface TeacherStepProps extends TeacherFilter {
  /** Who is to be taught: only teachers who may teach all of them are listed (R-OPEN). */
  students: readonly TaughtChild[];
  onFilter: (patch: Partial<TeacherFilter>) => void;
  onPick: (teacher: BookingTeacherOption) => void;
}
