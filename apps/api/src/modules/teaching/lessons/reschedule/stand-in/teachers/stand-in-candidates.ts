import { proposeStandIns, rankStandIns, type StandInRow, type StandInTeacher } from '@ab/schedule';
import type { CoverTeacher, StandInTeacherRow } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { StaffPhotos } from '@/common/storage/avatars/staff-photos';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { RuleProjectionRepo } from '@/modules/teaching/scheduling';
import { askedWeeks } from './asked-weeks';
import { coverTeacher, standInOption, standInTeachers } from './stand-in-teacher.mapper';
import { StandInTeachersRepo } from './stand-in-teachers.repo';

interface Candidates {
  teachers: StandInTeacher[];
  /** The academy's zone: it decides which day and week a lesson falls on. */
  tz: string;
}

/**
 * Who may take a lesson (docs/81 §5.5): the rules are @ab/schedule's, this loads what they ask,
 * the same few reads for one lesson or a whole leave.
 */
@Injectable()
export class StandInCandidates {
  constructor(
    private readonly repo: StandInTeachersRepo,
    private readonly rules: RuleProjectionRepo,
    private readonly settings: LessonsSettings,
    private readonly photos: StaffPhotos,
  ) {}

  /** Everybody the rules allow for one row, best first. */
  async rank(row: StandInRow): Promise<StandInTeacherRow[]> {
    const { teachers, tz } = await this.load([row]);
    const choices = rankStandIns(row, teachers, tz);
    const photos = await this.photos.ofTeachers(choices.map((choice) => choice.teacher_id));
    return choices.flatMap((choice) => standInOption(choice, { teachers, photos }));
  }

  /** One teacher a row, or null; accepting all of them books nobody twice. */
  async propose(rows: readonly StandInRow[]): Promise<Map<string, CoverTeacher | null>> {
    if (rows.length === 0) return new Map();
    const { teachers, tz } = await this.load(rows);
    const answers = proposeStandIns(rows, teachers, tz);
    const chosen = answers.flatMap(({ proposed }) => (proposed ? [proposed.teacher_id] : []));
    const photos = await this.photos.ofTeachers([...new Set(chosen)]);
    const shown = { teachers, photos };
    return new Map(
      answers.map(({ row_id, proposed }) => [row_id, coverTeacher(proposed, shown)] as const),
    );
  }

  private async load(rows: readonly StandInRow[]): Promise<Candidates> {
    const settings = await this.settings.read();
    const tz = settings.academy_timezone;
    const span = askedWeeks(rows, tz);
    const studentIds = [...new Set(rows.flatMap((row) => row.students.map(({ id }) => id)))];
    const [reads, pending] = await Promise.all([
      this.repo.read({ span, studentIds, alwaysOpen: settings.teachers_always_available }),
      this.rules.everyTeacher(span),
    ]);
    return { teachers: standInTeachers({ ...reads, pending }), tz };
  }
}
