import type { Json } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import {
  type WorkCleaned,
  workCleaned,
  type WorkDue,
  workDue,
  type WorkHealth,
  workHealth,
  type WorkItem,
  workItem,
} from '@/common/jobs/work/work.schemas';
import type {
  WorkClaim,
  WorkDueQuery,
  WorkFailedSince,
  WorkFinish,
  WorkRequest,
  WorkStore,
  WorkUpkeep,
} from '@/common/jobs/work/work.types';

const json = z.json();

/** public.work_items through its functions; a change that causes work calls enqueue_work in SQL. */
@Injectable()
export class WorkRepo implements WorkStore, WorkUpkeep {
  constructor(@Inject(DB) private readonly db: Db) {}

  async add(requests: readonly WorkRequest[]): Promise<number> {
    const p_items: Json = json.parse(requests);
    const { data, error } = await this.db.rpc('enqueue_work_items', { p_items });
    if (error) throw pgError(error);
    return data;
  }

  async claim({ lane, kinds, atOnce, take, holdMs, item }: WorkClaim): Promise<WorkItem[]> {
    const one = item === undefined ? {} : { id: item };
    const p = { lane, kinds: [...kinds], at_once: atOnce, take, hold_ms: holdMs, ...one };
    const { data, error } = await this.db.rpc('claim_work', { p });
    if (error) throw pgError(error);
    return z.array(workItem).parse(data);
  }

  async due({ kinds, limit }: WorkDueQuery): Promise<WorkDue[]> {
    const args = { p_kinds: [...kinds], p_limit: limit };
    const { data, error } = await this.db.rpc('due_work', args);
    if (error) throw pgError(error);
    return z.array(workDue).parse(data);
  }

  async finish({ id, token }: Pick<WorkItem, 'id' | 'token'>, end: WorkFinish): Promise<boolean> {
    const args = { p_id: id, p_token: token, p_result: end };
    const { data, error } = await this.db.rpc('finish_work', args);
    if (error) throw pgError(error);
    return data;
  }

  async failedSince({ kind, from, upTo }: WorkFailedSince): Promise<number> {
    const { data, error } = await this.db
      .from('work_items')
      .select('id')
      .eq('kind', kind)
      .eq('state', 'failed')
      .gte('ended_at', from.toISOString())
      .limit(upTo);
    if (error) throw pgError(error);
    return data.length;
  }

  async clean(): Promise<WorkCleaned> {
    const { data, error } = await this.db.rpc('clean_work_items');
    if (error) throw pgError(error);
    return workCleaned.parse(data);
  }

  async health(): Promise<WorkHealth[]> {
    const { data, error } = await this.db.rpc('work_health');
    if (error) throw pgError(error);
    return z.array(workHealth).parse(data);
  }
}
