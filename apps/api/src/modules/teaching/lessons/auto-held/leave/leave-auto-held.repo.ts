import { LEAVE_ANSWER_MAX_AGE_MS } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readChunked, readChunkedAll } from '@/common/db/read-all';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { SameHourLesson } from '@/modules/teaching/lesson-links';
import type { OpenEndedLesson } from '@/modules/teaching/lessons/auto-held/auto-held.plan';
import { AutoHeldRepo } from '@/modules/teaching/lessons/auto-held/auto-held.repo';

interface Ended {
  from: Date;
  until: Date;
}

const latest = (a: Date, b: Date): Date => (a.getTime() >= b.getTime() ? a : b);

/**
 * The outcome job's reads while the leave lessons part is on (docs/83-hr.md §5.8): without the
 * lessons of a leave that nobody decided, and with the older ones answered «as usual», whose answer
 * may come after the job's own 14 days.
 */
@Injectable()
export class LeaveAutoHeldRepo extends AutoHeldRepo {
  constructor(
    @Inject(DB) private readonly leaves: Db,
    private readonly gate: HrPartGate,
    private readonly sameHour: SameHourLesson,
  ) {
    super(leaves);
  }

  override async openEnded(w: Ended): Promise<OpenEndedLesson[]> {
    const recent = await super.openEnded(w);
    if (!(await this.gate.on('leave_lessons'))) return recent;
    const ended = [...(await this.answeredLate(w)), ...recent];
    const undecided = await this.undecided(ended.map((lesson) => lesson.id));
    return ended.filter((lesson) => !undecided.has(lesson.id));
  }

  /** A family told of the same hour before a stand-in took the lesson is not told again. */
  override async reminded(
    lessonIds: readonly string[],
    visited: ReadonlySet<string>,
  ): Promise<Map<string, number>> {
    const own = await super.reminded(lessonIds, visited);
    const pairs = [...(await this.sameHour.before(lessonIds))].flatMap(([id, earlier]) =>
      earlier.map((before) => ({ id, before })),
    );
    if (pairs.length === 0) return own;
    const cameLater = pairs.filter(({ id }) => visited.has(id)).map(({ before }) => before);
    const earlierIds = [...new Set(pairs.map(({ before }) => before))];
    const [earlier, edited] = await Promise.all([
      super.reminded(earlierIds, new Set(cameLater)),
      this.editedAt(earlierIds),
    ]);
    const toldOf = (id: string): number => {
      const at = earlier.get(id) ?? 0;
      return at > (edited.get(id) ?? 0) ? at : 0;
    };
    for (const { id, before } of pairs) {
      const at = Math.max(own.get(id) ?? 0, toldOf(before));
      if (at > 0) own.set(id, at);
    }
    return own;
  }

  /** When the hour of each was last edited: a message made before that named another hour. */
  private async editedAt(lessonIds: readonly string[]): Promise<ReadonlyMap<string, number>> {
    const edited = await readChunked(lessonIds, (chunk) =>
      this.leaves
        .from('lessons')
        .select('id, time_edited_at')
        .in('id', chunk)
        .not('time_edited_at', 'is', null),
    );
    return new Map(edited.map((row) => [row.id, Date.parse(row.time_edited_at ?? '')]));
  }

  /** Never one that ended before the job's own start (outcomesSince), as in its usual window. */
  private async answeredLate({ from: until, until: last }: Ended): Promise<OpenEndedLesson[]> {
    const oldest = new Date(last.getTime() - LEAVE_ANSWER_MAX_AGE_MS);
    const from = latest(await this.outcomesSince(), oldest);
    if (from.getTime() >= until.getTime()) return [];
    const older = await super.openEnded({ from, until: new Date(until.getTime() - 1) });
    const kept = await this.kept(older.map((lesson) => lesson.id));
    return older.flatMap((l) => (kept.has(l.id) ? [{ ...l, keptInLeave: true }] : []));
  }

  private async kept(lessonIds: readonly string[]): Promise<ReadonlySet<string>> {
    const rows = await readChunkedAll(lessonIds, (chunk, from, to) =>
      this.leaves
        .from('audit_log')
        .select('entity_id')
        .eq('entity', 'lessons')
        .eq('action', 'kept_in_leave')
        .in('entity_id', chunk)
        .order('id')
        .range(from, to),
    );
    return new Set(rows.map((row) => row.entity_id));
  }

  private async undecided(lessonIds: readonly string[]): Promise<ReadonlySet<string>> {
    return new Set(
      await readChunked(lessonIds, (chunk) =>
        this.leaves.rpc('lessons_undecided_in_leave', { p_lessons: chunk }),
      ),
    );
  }
}
