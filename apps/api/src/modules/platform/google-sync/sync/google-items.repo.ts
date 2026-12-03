import {
  GOOGLE_SYNC_KINDS,
  GOOGLE_SYNC_STATES,
  type GoogleSkipReason,
  type GoogleSyncKind,
  type GoogleSyncState,
} from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { patchOf } from './google-items.mapper';
import type { ClaimPatch, ItemClaim, ItemCounts, ItemResult, SiblingItem, SyncItem } from './google-items.types';

const UNMAPPED_SKIPS = ['teacher_unmapped', 'student_unmapped', 'drive_unconfirmed'] as const;
const ITEMS = 'google_sync_items';

/** The outbox: claim with a token, finish only that claim (a re-queue meanwhile wins), retry. */
@Injectable()
export class GoogleItemsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async claim(limit: number): Promise<SyncItem[]> {
    const stale = new Date(Date.now() - 10 * 60_000).toISOString();
    const { data, error } = await this.db.rpc('google_sync_claim', {
      p_limit: limit,
      p_stale_before: stale,
    });
    if (error) throw pgError(error);
    const rank = (i: SyncItem) => GOOGLE_SYNC_KINDS.indexOf(i.kind);
    // UPDATE … RETURNING keeps no order: a report's PDF must run before its rows in the same pass.
    return [...(data as SyncItem[])].sort((a, b) => rank(a) - rank(b));
  }

  /**
   * Records this claim's outcome (the Google id first, always). When the subject changed while the
   * worker held it (dirty), the row is queued again with the id kept (dropped if gone, §2.4).
   */
  async finish(item: ItemClaim, result: ItemResult): Promise<boolean> {
    if (!item.claim_token) return false;
    const { data, error } = await this.db
      .from(ITEMS)
      .update(patchOf(result, new Date()))
      .eq('id', item.id)
      .eq('claim_token', item.claim_token)
      .select('dirty');
    if (error) throw pgError(error);
    if (data[0]?.dirty) await this.requeueDirty(item.id, result.state === 'gone');
    return data.length === 1;
  }

  private async requeueDirty(id: string, gone: boolean): Promise<void> {
    const reset = { state: 'pending' as const, dirty: false, content_hash: null, attempts: 0 };
    const clear = { skip_reason: null, planned: null, ...(gone ? { google_id: null } : {}) };
    const again = await this.db
      .from(ITEMS)
      .update({ ...reset, ...clear, next_attempt_at: new Date().toISOString() })
      .eq('id', id)
      .is('claim_token', null);
    if (again.error) throw pgError(again.error);
  }

  /** A report PDF reached Drive: its attendance and summary rows that waited or failed rerun. */
  async requeueReportRows(input: { reportId: string; studentId: string | null }): Promise<void> {
    const subjects = [input.reportId, ...(input.studentId ? [input.studentId] : [])];
    const now = new Date().toISOString();
    const { error } = await this.db
      .from(ITEMS)
      .update({ state: 'pending', attempts: 0, next_attempt_at: now, skip_reason: null, last_error: null })
      .in('kind', ['attendance_row', 'summary_row'])
      .in('subject_id', subjects)
      .in('state', ['failed', 'skipped'])
      // A failed row has no skip_reason: `neq` alone would drop it (NULL <> x is not true).
      .or('skip_reason.is.null,skip_reason.neq.already_in_sheet');
    if (error) throw pgError(error);
  }

  /** Keeps this claim fresh during a slow pass: no second worker takes it over. */
  async touch(item: ItemClaim): Promise<void> {
    await this.updateClaim(item, { claimed_at: new Date().toISOString() });
  }
  /** Release a claim untouched (the pass stopped: the account is disconnected). */
  async release(item: ItemClaim): Promise<void> {
    await this.updateClaim(item, { claimed_at: null, claim_token: null });
  }

  private async updateClaim(item: ItemClaim, patch: ClaimPatch): Promise<void> {
    if (!item.claim_token) return;
    await this.db.from(ITEMS).update(patch).eq('id', item.id).eq('claim_token', item.claim_token);
  }

  /** The google ids of another item (a report's PDF for its attendance row). */
  async sibling(input: { kind: GoogleSyncKind; subjectId: string }): Promise<SiblingItem | null> {
    const { data, error } = await this.db
      .from(ITEMS)
      .select('state, google_id, google_parent_id, skip_reason')
      .eq('kind', input.kind)
      .eq('subject_id', input.subjectId)
      .maybeSingle();
    if (error) throw pgError(error);
    return data;
  }

  async reconcile(): Promise<number> {
    const { data, error } = await this.db.rpc('google_sync_reconcile');
    if (error) throw pgError(error);
    return data;
  }

  async requeue(reason: GoogleSkipReason): Promise<number> {
    const { data, error } = await this.db.rpc('google_sync_requeue', { p_reason: reason });
    if (error) throw pgError(error);
    return data;
  }

  /** A gone row is not retried: what was deleted in Google returns only on lesson change (§2.4). */
  async retry(id: string): Promise<boolean> {
    const now = new Date().toISOString();
    const clear = { last_error: null, skip_reason: null, planned: null };
    const reset = { state: 'pending' as const, attempts: 0, next_attempt_at: now, ...clear };
    const { data, error } = await this.db
      .from(ITEMS)
      .update(reset)
      .eq('id', id)
      .in('state', ['failed', 'skipped'])
      .is('claim_token', null)
      .select('id');
    if (error) throw pgError(error);
    return data.length === 1;
  }

  async counts(): Promise<ItemCounts> {
    const [states, skipped] = await Promise.all([
      Promise.all(GOOGLE_SYNC_STATES.map((state) => this.countOf(state))),
      Promise.all(UNMAPPED_SKIPS.map((reason) => this.countOf('skipped', reason))),
    ]);
    const counts = Object.fromEntries(GOOGLE_SYNC_STATES.map((s, i) => [s, states[i] ?? 0]));
    const skips = Object.fromEntries(UNMAPPED_SKIPS.map((r, i) => [r, skipped[i] ?? 0]));
    return { counts: counts as ItemCounts['counts'], skips };
  }

  private async countOf(state: GoogleSyncState, reason?: GoogleSkipReason): Promise<number> {
    const base = this.db.from(ITEMS).select('id', { count: 'exact', head: true }).eq('state', state);
    const { count, error } = await (reason ? base.eq('skip_reason', reason) : base);
    if (error) throw pgError(error);
    return count ?? 0;
  }
}
