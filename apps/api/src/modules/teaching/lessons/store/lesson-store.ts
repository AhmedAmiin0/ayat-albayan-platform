import type { LessonStatus } from '@ab/catalog';
import type { LessonEvent } from '@ab/schedule';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuditEntry } from '@/common/audit/audit.service';
import {
  isLeaveLessonChange,
  LessonEvents,
  type ScheduleChange,
} from '@/common/infra/events/lesson-events';
import type { ChangeSet, QueuedMessage, TimeEditChange } from '@/modules/teaching/scheduling/change-set';
import { errorCode } from '@/common/http/errors';
import { LessonWriter } from '@/modules/teaching/scheduling/occurrences/lesson-writer';
import type { LessonRow } from './lesson-row';
import { LessonsRepo } from '@/modules/teaching/lessons/lessons.repo';
import { FamilyMoveNotice } from '@/modules/teaching/schedule-notices';
import { invalidTransition } from '@/modules/teaching/lessons/status/transition';

export type Commit = {
  change: ChangeSet;
  /** Written by apply_lesson_changes in the same transaction; its actor is change.actor. */
  audit: Omit<AuditEntry, 'actorId'>;
  /** Reported in the 409 when the compare-and-set loses (the lesson changed meanwhile). */
  transition: { from: LessonStatus; event: LessonEvent };
  /**
   * The teacher and the family hear it after the commit (ScheduleNotices). A move
   * (lesson_rescheduled): FamilyMoveNotice first chooses the family's one message for it.
   */
  notice?: ScheduleChange;
  /** Announced after `notice`, as they are (lostLessonNotices, endedStandInNotices). */
  lost?: readonly ScheduleChange[];
};

/** Lesson reads + audited atomic writes, shared by the lesson services. R-NFR-03. */
@Injectable()
export class LessonStore {
  constructor(
    readonly queries: LessonsRepo,
    private readonly writer: LessonWriter,
    private readonly events: LessonEvents,
    private readonly move: FamilyMoveNotice,
  ) {}

  async get(id: string): Promise<LessonRow> {
    const row = await this.queries.get(id);
    if (!row) throw new NotFoundException();
    return row;
  }

  /**
   * One transaction (apply_lesson_changes) with its audit row: never committed unaudited. After it
   * commits, LessonEvents tells the balance alerts (R-SUB-02) which lessons changed.
   */
  async commit({ change, audit, transition, notice: asked, lost }: Commit): Promise<void> {
    const { entity, entityId, action, before, after } = audit;
    const to = change.lessons?.find((l) => l.id === movedId(asked))?.starts_at;
    const { notice, messages } = await this.family({ notice: asked, to, messages: change.messages });
    const applied = messages ? { ...change, messages } : change;
    const row = { entity, entity_id: entityId, action, before, after };
    try {
      await this.writer.apply({ ...applied, audit: row });
    } catch (e) {
      if (errorCode(e) === 'invalid_transition') {
        throw invalidTransition(transition.from, transition.event);
      }
      throw e;
    }
    await this.events.changed((change.changes ?? []).map((c) => c.id));
    await this.tell([notice, ...(lost ?? [])]);
  }

  private async tell(changes: readonly (ScheduleChange | undefined)[]): Promise<void> {
    for (const change of changes) if (change) await this.events.scheduleChanged(change);
  }

  /** R-SCH-11: no changes[], so balance alerts (R-SUB-02) are told explicitly; 409 stale_time. */
  async retime(change: TimeEditChange, asked?: ScheduleChange): Promise<void> {
    const moving = { notice: asked, to: change.to.starts_at, messages: change.messages };
    const { notice, messages } = await this.family(moving);
    await this.writer.retime({ ...change, messages: messages ?? change.messages });
    await this.events.changed([change.lesson_id]);
    if (notice) await this.events.scheduleChanged(notice);
  }

  /**
   * A move (lesson_rescheduled to the start `to`): ONE family message, lesson_rescheduled or the
   * booking confirmation (FamilyMoveNotice); the notice carries the choice. Anything else: as is,
   * a stand-in too, at any hour: its confirmation names the teacher (docs/81 §5.7).
   */
  private async family(m: Moving): Promise<Moving> {
    const { notice, to, messages } = m;
    if (!isMove(notice) || !to) return m;
    const chosen = await this.move.choose({ from: notice.fromStartsAt, to }, messages ?? []);
    const familyNotice = chosen.familyNotice;
    return { notice: { ...notice, familyNotice }, messages: messages && chosen.messages };
  }
}

interface Moving {
  notice?: ScheduleChange;
  to?: string;
  messages?: QueuedMessage[];
}

type Move = Extract<ScheduleChange, { kind: 'lesson_rescheduled' }>;

const isMove = (n?: ScheduleChange): n is Move =>
  n?.kind === 'lesson_rescheduled' && !isLeaveLessonChange(n);

const movedId = (n?: ScheduleChange): string | undefined =>
  n?.kind === 'lesson_rescheduled' ? n.lessonId : undefined;
