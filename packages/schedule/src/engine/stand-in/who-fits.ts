import { findConflicts } from '../conflicts/conflicts';
import { mayTeach } from './may-teach';
import type { StandInRow, StandInStudent, StandInTeacher } from './stand-in.types';

type Rule = (teacher: StandInTeacher, row: StandInRow) => boolean;

const isWished = (teacher: StandInTeacher, { teacher_gender_pref }: StandInStudent): boolean =>
  teacher_gender_pref === null || teacher_gender_pref === teacher.gender;

const isFree: Rule = (teacher, row) =>
  findConflicts({
    proposed: row.hours,
    teacherLessons: teacher.lessons,
    studentLessons: [],
    availability: teacher.availability,
    timeOff: teacher.time_off,
  }).length === 0;

const RULES: readonly Rule[] = [
  (teacher, row) => teacher.id !== row.teacher_id,
  (teacher) => teacher.status === 'active',
  (teacher, row) => row.students.every((s) => mayTeach(teacher, s) && isWished(teacher, s)),
  (teacher, row) => row.programs.every((program) => teacher.programs.includes(program)),
  isFree,
];

/** Every rule of docs/81 §5.5, cheapest first; all of them hold for each student and hour. */
export const whoFits = (row: StandInRow, teachers: readonly StandInTeacher[]): StandInTeacher[] =>
  teachers.filter((teacher) => RULES.every((rule) => rule(teacher, row)));
