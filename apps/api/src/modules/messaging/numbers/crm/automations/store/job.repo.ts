import type { Json } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import {
  claimedRunSchema,
  runFactsSchema,
  startedSchema,
  type ClaimedRun,
  type RunFacts,
} from './store.schemas';
import type { AssignWrite, TagWrite } from './store.types';

const flag = z.boolean();

/** The job's, the listeners' and the send check's calls: runs only, never an automation lock. */
@Injectable()
export class AutomationJobRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async claim(limit: number, now: Date): Promise<ClaimedRun[]> {
    const res = await this.db.rpc('crm_automation_claim', {
      p_limit: limit,
      p_now: now.toISOString(),
    });
    return z.array(claimedRunSchema).parse(rows(res));
  }

  /** Facts per run; a run whose stored steps no longer parse is left out (and fails). */
  async facts(runIds: readonly string[], dayStart: Date): Promise<Map<string, RunFacts>> {
    if (runIds.length === 0) return new Map();
    const res = await this.db.rpc('crm_automation_facts', {
      p_runs: [...runIds],
      p_day_start: dayStart.toISOString(),
    });
    const parsed = rows(res).flatMap((r) => {
      const one = runFactsSchema.safeParse(r);
      return one.success ? [one.data] : [];
    });
    return new Map(parsed.map((f) => [f.run_id, f]));
  }

  /** One run as a claim would give it, with its state (the send check). */
  async runOf(runId: string): Promise<{ run: ClaimedRun; state: string } | null> {
    const res = await this.db
      .from('crm_automation_runs')
      .select(
        'id, automation_id, version_id, contact_id, next_step, depth, is_test, started_at, version, state',
      )
      .eq('id', runId)
      .maybeSingle();
    const row = maybe(res);
    if (row === null) return null;
    return { run: claimedRunSchema.parse({ ...row, run_id: row.id }), state: row.state };
  }

  async advance(runId: string, version: number, step: Json): Promise<boolean> {
    const res = await this.db.rpc('crm_automation_advance', {
      p_run: runId,
      p_version: version,
      p_step: step,
    });
    return flag.parse(maybe(res));
  }

  async tag(input: TagWrite): Promise<boolean> {
    const res = await this.db.rpc('crm_automation_tag', {
      p_run: input.runId,
      p_version: input.version,
      p_tag: input.tagId,
      p_op: input.op,
      p_step: input.step,
    });
    return flag.parse(maybe(res));
  }

  async halt(automationId: string, reason: string): Promise<boolean> {
    return flag.parse(
      maybe(await this.db.rpc('crm_automation_halt', { p_id: automationId, p_reason: reason })),
    );
  }

  async offAll(reason: string): Promise<number> {
    return maybe(await this.db.rpc('crm_automation_off_all', { p_reason: reason }));
  }

  async sectionFlipped(since: Date): Promise<boolean> {
    const res = await this.db.rpc('crm_automation_section_flipped', {
      p_since: since.toISOString(),
    });
    return flag.parse(maybe(res));
  }

  async startOnTag(input: { eventKey: string; contactId: string; tagId: string }): Promise<number> {
    const res = await this.db.rpc('crm_automation_start', {
      p_kind: 'tag_added',
      p_event_key: input.eventKey,
      p_contact: input.contactId,
      p_facts: { tag_id: input.tagId },
    });
    return startedSchema.parse(maybe(res)).started;
  }

  async onMessage(messageId: string): Promise<number> {
    const res = await this.db.rpc('crm_automation_on_message', { p_message: messageId });
    return startedSchema.parse(maybe(res)).started;
  }

  async merge(kept: string, merged: string): Promise<number> {
    return maybe(await this.db.rpc('crm_automation_merge', { p_kept: kept, p_merged: merged }));
  }

  async turns(): Promise<{ id: string; available: boolean; lastAssignedAt: string | null }[]> {
    const found = rows(await this.db.rpc('crm_inbox_turns'));
    return found.map((t) => ({
      id: t.profile_id,
      available: t.available,
      lastAssignedAt: t.last_assigned_at,
    }));
  }

  /** Advances first, then assigns, in one transaction: a lost lease assigns nobody. */
  async assignStep(input: AssignWrite): Promise<boolean> {
    const res = await this.db.rpc('crm_automation_assign', {
      p_run: input.runId,
      p_version: input.version,
      p_assign: {
        conversation_id: input.conversationId,
        profile_id: input.profileId,
        by: input.by,
      },
      p_step: input.step,
    });
    return flag.parse(maybe(res));
  }
}
