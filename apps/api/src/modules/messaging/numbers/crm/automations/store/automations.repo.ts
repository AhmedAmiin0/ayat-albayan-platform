import type { Json } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import {
  testResultSchema,
  writeResultSchema,
  type TestResult,
  type WriteResult,
} from './store.schemas';
import type { AutomationRecord, AutomationWrite, StateWrite } from './store.types';

const COLUMNS =
  'id, name, state, stop_reason, draft, imported, version, updated_at, live:crm_automation_versions!crm_automations_live_fk(no, trigger_kind, published_at)';
/** Far above the dozens an academy keeps; the list is one page. */
const LIST_MAX = 200;

const idSchema = z.uuid();

/** The automations and the editor's writes (each RPC checks the actor's right again). */
@Injectable()
export class AutomationsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(): Promise<AutomationRecord[]> {
    const res = await this.db.from('crm_automations').select(COLUMNS).order('name').limit(LIST_MAX);
    return rows(res);
  }

  async read(id: string): Promise<AutomationRecord | null> {
    return maybe(await this.db.from('crm_automations').select(COLUMNS).eq('id', id).maybeSingle());
  }

  /** Non-test starts of each automation since `since`. */
  async starts(since: Date): Promise<Map<string, number>> {
    const found = rows(
      await this.db.rpc('crm_automation_starts', { p_since: since.toISOString() }),
    );
    return new Map(found.map((r) => [r.automation_id, r.starts]));
  }

  async create(actor: string, draft: Json): Promise<string> {
    const res = await this.db.rpc('crm_automation_create', { p_actor: actor, p_draft: draft });
    return idSchema.parse(maybe(res));
  }

  async save(input: AutomationWrite): Promise<WriteResult> {
    const res = await this.db.rpc('crm_automation_save', {
      p_id: input.id,
      p_actor: input.actor,
      p_version: input.version,
      p_draft: input.body,
    });
    return writeResultSchema.parse(maybe(res));
  }

  async publish(input: AutomationWrite): Promise<WriteResult> {
    const res = await this.db.rpc('crm_automation_publish', {
      p_id: input.id,
      p_actor: input.actor,
      p_version: input.version,
      p_live: input.body,
    });
    return writeResultSchema.parse(maybe(res));
  }

  async setState(input: StateWrite): Promise<WriteResult> {
    const res = await this.db.rpc('crm_automation_set', {
      p_id: input.id,
      p_actor: input.actor,
      p_from: input.from,
      p_to: input.to,
      p_version: input.version,
      p_reason: null,
    });
    return writeResultSchema.parse(maybe(res));
  }

  async test(input: { id: string; actor: string; contact: string }): Promise<TestResult> {
    const res = await this.db.rpc('crm_automation_test', {
      p_id: input.id,
      p_actor: input.actor,
      p_contact: input.contact,
    });
    return testResultSchema.parse(maybe(res));
  }
}
