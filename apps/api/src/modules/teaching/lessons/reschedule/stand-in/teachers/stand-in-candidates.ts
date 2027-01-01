import { isRegularAway, proposeStandIns, rankStandIns, type StandInRow } from '@ab/schedule';
import type { CoverTeacher, StandInTeacherRow } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { StaffPhotos } from '@/common/storage/avatars/staff-photos';
import { StandInLoads } from './stand-in-loads';
import { coverTeacher, standInOption } from './stand-in-teacher.mapper';

interface Ranked {
  items: StandInTeacherRow[];
  isRegularAway: boolean;
}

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

  /** Everybody the rules allow for one row, best first, and why its own teacher may be missing. */
  async rank(asked: StandInRow): Promise<Ranked> {
    const { rows, teachers, tz } = await this.loads.of([asked]);
    const choices = rows.flatMap((row) => rankStandIns(row, teachers, tz));
    const photos = await this.photos.ofTeachers(choices.map((choice) => choice.teacher_id));
    return {
      items: choices.flatMap((choice) => standInOption(choice, { teachers, photos })),
      isRegularAway: isRegularAway(asked, teachers),
    };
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
