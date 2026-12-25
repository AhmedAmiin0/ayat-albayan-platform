import { FOLLOW_UP_STATUSES, type FollowUpNote } from '@ab/shared';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { MARKETING_STOPS, type MarketingStops } from '@/common/rules/marketing';
import { OwnNumbers } from '@/modules/messaging/numbers';
import type { QueuedMessage } from '@/modules/messaging/reminders/queued-row';
import { approvedTemplates, queueMessages } from '@/modules/messaging/reminders/reminders.repo';
import { readAll } from '@/common/db/read-all';
import { wakeOn } from '@/common/jobs';
import { done, maybe, rows } from '@/common/db/errors';
import type { FollowUpLeadRow, StageRow } from './follow-ups.plan';

const LEAD_SELECT =
  'id, phone_e164, tz, qualification, status, follow_up_paused, follow_up_stage, last_inbound_at, created_at, next_follow_up_at, follow_up_note' as const;

/** leads columns the job keeps current for the lead panel (followUps.next / followUps.note). */
interface LeadFollowUpState {
  next_follow_up_at: string | null;
  follow_up_note: FollowUpNote | null;
}

export interface AdvanceInput {
  id: string;
  /** The stage just sent; the update is a compare-and-set on it. */
  stage: number;
  next: Date | null;
}

/** Reads and idempotent writes of the follow-up job (R-LEAD-05, docs/12 §7). */
@Injectable()
export class FollowUpsRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    /** The academy's own numbers: their old lead never gets a follow-up. */
    @Optional() private readonly own?: OwnNumbers,
    /** The marketing stop list (global); absent (unit tests) = nobody stopped. */
    @Optional() @Inject(MARKETING_STOPS) private readonly stops?: MarketingStops,
  ) {}

  /**
   * Leads in a follow-up status, not paused, with a follow-up left (stage < stages); never our own
   * numbers, nor a phone with an open marketing stop (a family member's stop counts too).
   */
  async candidates(stages: number): Promise<FollowUpLeadRow[]> {
    const own = this.own ? await this.own.notIn() : null;
    const leads = await readAll<FollowUpLeadRow>((from, to) => {
      let query = this.db
        .from('leads')
        .select(LEAD_SELECT)
        .in('status', [...FOLLOW_UP_STATUSES])
        .eq('follow_up_paused', false)
        .lt('follow_up_stage', stages);
      if (own) query = query.not('phone_e164', 'in', own);
      return query.order('id').range(from, to);
    });
    const stopped = await this.stopped(leads.map((l) => l.phone_e164));
    return leads.filter((l) => !stopped.has(l.phone_e164));
  }

  /** The phones with an open marketing stop; a failed read throws (the run sends nothing). */
  private async stopped(phones: readonly string[]): Promise<ReadonlySet<string>> {
    const open = this.stops && phones.length > 0 ? await this.stops.open(phones) : [];
    return new Set(open.map((o) => o.external_id));
  }

  async approved(): Promise<boolean> {
    return (await approvedTemplates(this.db, ['follow_up_slots'])).has('follow_up_slots');
  }

  /** A new row wakes the sender (docs/42 42-1); a tick's wakes coalesce into one extra pass. */
  async queue(row: QueuedMessage): Promise<number> {
    return wakeOn(await queueMessages(this.db, [row]));
  }

  /** Active teachers: whose free slots are proposed (the lead has no program / teacher yet). */
  async activeTeacherIds(): Promise<string[]> {
    const data = rows(await this.db.from('teachers').select('id').eq('status', 'active').order('id'));
    return data.map((t) => t.id);
  }

  /** The row already queued for this follow-up (its dedup key), if any. */
  async stageRow(dedupKey: string): Promise<StageRow | null> {
    const data = maybe(await this.db
      .from('messages')
      .select('id, status, error_code')
      .eq('dedup_key', dedupKey)
      .maybeSingle());
    return data;
  }

  /** Frees the key of a follow-up that expired / went stale unsent, so fresh slots can go out. */
  async drop(id: string): Promise<void> {
    done(await this.db.from('messages').delete().eq('id', id).eq('status', 'failed'));
  }

  /** Keeps next_follow_up_at (the computed due time) and follow_up_note current for the lead panel. */
  async sync(id: string, state: LeadFollowUpState): Promise<void> {
    done(await this.db.from('leads').update(state).eq('id', id));
  }

  /** stage → stage + 1 (CAS): false when another run, or a new inbound, changed it meanwhile. */
  async advance(input: AdvanceInput): Promise<boolean> {
    const data = rows(await this.db
      .from('leads')
      .update({
        follow_up_stage: input.stage + 1,
        next_follow_up_at: input.next?.toISOString() ?? null,
        follow_up_note: null,
      })
      .eq('id', input.id)
      .eq('follow_up_stage', input.stage)
      .select('id'));
    return data.length > 0;
  }
}
