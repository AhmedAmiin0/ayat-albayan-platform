import type { StandInRow, StandInStudent } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { TeacherFit } from '@/modules/people/teachers';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { RuleProjectionRepo } from '@/modules/teaching/scheduling';
import { askedWeeks } from './asked-weeks';
import { standInTeachers } from './stand-in-teacher.mapper';
import type { KnownTeacher } from './stand-in-teachers.types';
import { StandInTeachersRepo } from './stand-in-teachers.repo';

interface Candidates {
  /** What was asked, with the wishes that count today. */
  rows: readonly StandInRow[];
  teachers: KnownTeacher[];
  /** The academy's zone: it decides which day and week a lesson falls on. */
  tz: string;
}

const isGirl = ({ gender }: StandInStudent): boolean => gender === 'female';

const withoutWish = (student: StandInStudent): StandInStudent =>
  isGirl(student) ? { ...student, teacher_gender_pref: null } : student;

/** What the rules of a stand-in ask about the teachers and the students of some lessons. */
@Injectable()
export class StandInLoads {
  constructor(
    private readonly repo: StandInTeachersRepo,
    private readonly rules: RuleProjectionRepo,
    private readonly settings: LessonsSettings,
    private readonly fit: TeacherFit,
  ) {}

  async of(asked: readonly StandInRow[]): Promise<Candidates> {
    const settings = await this.settings.read();
    const tz = settings.academy_timezone;
    const span = askedWeeks(asked, tz);
    const studentIds = [...new Set(asked.flatMap((row) => row.students.map(({ id }) => id)))];
    const [reads, pending, rows] = await Promise.all([
      this.repo.read({ span, studentIds, alwaysOpen: settings.teachers_always_available }),
      this.rules.everyTeacher(span),
      this.withWishes(asked),
    ]);
    return { rows, teachers: standInTeachers({ ...reads, pending }), tz };
  }

  /** While only women teach girls, the wish in a girl's file says nothing (R-OPEN). */
  private async withWishes(asked: readonly StandInRow[]): Promise<readonly StandInRow[]> {
    const girl = asked.flatMap((row) => row.students).find(isGirl);
    if (!(await this.fit.onlyWomen(girl?.gender))) return asked;
    return asked.map((row) => ({ ...row, students: row.students.map(withoutWish) }));
  }
}
