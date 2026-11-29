import type { LessonStatus } from '@ab/catalog';
import type { LessonEvent } from '@ab/schedule';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuditEntry } from '@/common/audit/audit.service';
import { LessonEvents, type ScheduleChange } from '@/common/infra/events/lesson-events';
import { errorCode } from '@/common/http/errors';
import {
  type ChangeSet,
  LessonWriter,
  type QueuedMessage,
  type TimeEditChange,
} from '@/modules/teaching/scheduling';
import type { LessonRow } from './lesson-row';
import { LessonsRepo } from '@/modules/teaching/lessons/lessons.repo';
import { FamilyMoveNotice } from '@/modules/teaching/schedule-notices';
import { invalidTransition } from '@/modules/teaching/lessons/status/transition';

export interface Commit {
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
}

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
  async commit({ change, audit, transition, notice: asked }: Commit): Promise<void> {
    const { entity, entityId, action, before, after } = audit;
    const to = change.lessons?.find((l) => l.id === movedId(asked))?.starts_at;
    const { notice, messages } = await this.family({
      notice: asked,
      to,
      messages: change.messages,
    });
    const applied = messages ? { ...change, messages } : change;
    const row = { entity, entity_id: entityId, action, before, after };
    await this.apply({ ...applied, audit: row }, transition);
    await this.events.changed((change.changes ?? []).map((c) => c.id));
    if (notice) await this.events.scheduleChanged(notice);
  }

  /** A lost compare-and-set reports the transition that was tried (409); anything else as is. */
  private async apply(change: ChangeSet, { from, event }: Commit['transition']): Promise<void> {
    try {
      await this.writer.apply(change);
    } catch (e) {
      if (errorCode(e) === 'invalid_transition') throw invalidTransition(from, event);
      throw e;
    }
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
   * booking confirmation (FamilyMoveNotice); the notice carries the choice. Anything else: as is.
   */
  private async family(m: Moving): Promise<Moving> {
    const { notice, to, messages } = m;
    if (notice?.kind !== 'lesson_rescheduled' || !to) return m;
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

const movedId = (n?: ScheduleChange): string | undefined =>
  n?.kind === 'lesson_rescheduled' ? n.lessonId : undefined;
