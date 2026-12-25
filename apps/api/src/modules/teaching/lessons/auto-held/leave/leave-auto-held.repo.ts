import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readChunked } from '@/common/db/read-all';
import { HrPartGate } from '@/modules/platform/hr-gate';
import type { OpenEndedLesson } from '@/modules/teaching/lessons/auto-held/auto-held.plan';
import { AutoHeldRepo } from '@/modules/teaching/lessons/auto-held/auto-held.repo';

/**
 * The outcome job's reads, without the lessons of a leave that nobody decided: while the leave
 * lessons part is on, those stay open until somebody answers or a report comes (docs/81 §5.8).
 */
@Injectable()
export class LeaveAutoHeldRepo extends AutoHeldRepo {
  constructor(
    @Inject(DB) private readonly leaves: Db,
    private readonly gate: HrPartGate,
  ) {
    super(leaves);
  }

  override async openEnded(w: { from: Date; until: Date }): Promise<OpenEndedLesson[]> {
    const ended = await super.openEnded(w);
    if (!(await this.gate.on('leave_lessons'))) return ended;
    const undecided = await this.undecided(ended.map((lesson) => lesson.id));
    return ended.filter((lesson) => !undecided.has(lesson.id));
  }

  private async undecided(lessonIds: readonly string[]): Promise<ReadonlySet<string>> {
    return new Set(
      await readChunked(lessonIds, (chunk) =>
        this.leaves.rpc('lessons_undecided_in_leave', { p_lessons: chunk }),
      ),
    );
  }
}
