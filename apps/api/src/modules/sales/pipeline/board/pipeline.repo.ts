import { Inject, Injectable } from '@nestjs/common';
import type { LeadStatus } from '@ab/catalog';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type { PipelineCardRow, PipelineCardsAsk, PipelineTrialRow } from './board.types';

const STAFF_ROLES = ['admin', 'sales'] as const;
const PEOPLE_MAX = 200;

/** The pipeline's reads and its one write (migrations 20261230000100-120), service role only. */
@Injectable()
export class PipelineRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async cards(ask: PipelineCardsAsk): Promise<PipelineCardRow[]> {
    return rows(
      await this.db.rpc('crm_pipeline_cards', {
        p_viewer: ask.viewer,
        p_owner_mode: ask.mode,
        p_owner: ask.owner,
        p_stage: ask.stage,
        p_after_at: ask.after?.at ?? null,
        p_after_id: ask.after?.id ?? null,
        p_limit: ask.limit,
        p_lead: ask.lead,
      }),
    );
  }

  async trials(viewer: string, leads: readonly string[]): Promise<PipelineTrialRow[]> {
    if (leads.length === 0) return [];
    return rows(
      await this.db.rpc('crm_pipeline_trials', { p_viewer: viewer, p_leads: [...leads] }),
    );
  }

  /** The new status, or null when the lead moved meanwhile or is gone (nothing written). */
  async move(input: { lead: string; from: LeadStatus; to: LeadStatus; actor: string }) {
    return maybe(
      await this.db.rpc('crm_lead_move', {
        p_lead: input.lead,
        p_from: input.from,
        p_to: input.to,
        p_actor: input.actor,
      }),
    );
  }

  /** Enabled admins and salespeople by name: the owner filter's choices, bounded. */
  async staff(): Promise<{ id: string; full_name: string }[]> {
    return rows(
      await this.db
        .from('profiles')
        .select('id, full_name')
        .in('role', STAFF_ROLES)
        .is('disabled_at', null)
        .order('full_name')
        .order('id')
        .limit(PEOPLE_MAX),
    );
  }

  /** The names of these profiles (an owner may be disabled since). */
  async names(ids: readonly string[]): Promise<{ id: string; full_name: string }[]> {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return [];
    return rows(await this.db.from('profiles').select('id, full_name').in('id', unique));
  }
}
