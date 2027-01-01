import { proposeStandIns, rankStandIns, type StandInRow } from '@ab/schedule';
import type { CoverTeacher, StandInTeacherRow } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { StaffPhotos } from '@/common/storage/avatars/staff-photos';
import { StandInLoads } from './stand-in-loads';
import { coverTeacher, standInOption } from './stand-in-teacher.mapper';

/**
 * Who may take a lesson (docs/83 §5.5): the rules are @ab/schedule's, StandInLoads reads what they
 * ask, the same few reads for one lesson or a whole leave.
 */
@Injectable()
export class StandInCandidates {
  constructor(
    private readonly loads: StandInLoads,
    private readonly photos: StaffPhotos,
  ) {}

  /** Everybody the rules allow for one row, best first. */
  async rank(asked: StandInRow): Promise<StandInTeacherRow[]> {
    const { rows, teachers, tz } = await this.loads.of([asked]);
    const choices = rows.flatMap((row) => rankStandIns(row, teachers, tz));
    const photos = await this.photos.ofTeachers(choices.map((choice) => choice.teacher_id));
    return choices.flatMap((choice) => standInOption(choice, { teachers, photos }));
  }

  /** One teacher a row, or null; accepting all of them books nobody twice. */
  async propose(asked: readonly StandInRow[]): Promise<Map<string, CoverTeacher | null>> {
    if (asked.length === 0) return new Map();
    const { rows, teachers, tz } = await this.loads.of(asked);
    const answers = proposeStandIns(rows, teachers, tz);
    const chosen = answers.flatMap(({ proposed }) => (proposed ? [proposed.teacher_id] : []));
    const photos = await this.photos.ofTeachers([...new Set(chosen)]);
    const shown = { teachers, photos };
    return new Map(
      answers.map(({ row_id, proposed }) => [row_id, coverTeacher(proposed, shown)] as const),
    );
  }
}
