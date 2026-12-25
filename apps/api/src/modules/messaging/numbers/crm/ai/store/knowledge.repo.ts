import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, one, rows } from '@/common/db/errors';
import type { AnswerKnowledge } from '@/modules/messaging/numbers/crm/ai/answer';
import type { KnowledgeChange, KnowledgeRow } from './store.types';

const ITEM = 'id, title, body, active, position, version, updated_at';
/** The page lists every text; a knowledge base of a few dozen texts stays far below this. */
const LIST_MAX = 200;

/** crm_ai_knowledge: the academy's own texts; `version` guards every write. */
@Injectable()
export class KnowledgeRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(): Promise<KnowledgeRow[]> {
    return rows(
      await this.db
        .from('crm_ai_knowledge')
        .select(ITEM)
        .order('position')
        .order('id')
        .limit(LIST_MAX),
    );
  }

  /** The best few active texts for a question (crm_ai_knowledge_find, at most 5). */
  async find(question: string, limit: number): Promise<AnswerKnowledge[]> {
    return rows(
      await this.db.rpc('crm_ai_knowledge_find', { p_question: question, p_limit: limit }),
    );
  }

  async titles(ids: readonly string[]): Promise<{ id: string; title: string }[]> {
    if (ids.length === 0) return [];
    return rows(
      await this.db
        .from('crm_ai_knowledge')
        .select('id, title')
        .in('id', [...ids]),
    );
  }

  async add(w: {
    title: string;
    body: string;
    active: boolean;
    by: string;
  }): Promise<KnowledgeRow> {
    const position = (await this.lastPosition()) + 1;
    const { title, body, active } = w;
    const row = { title, body, active, position, created_by: w.by, updated_by: w.by };
    return one(await this.db.from('crm_ai_knowledge').insert(row).select(ITEM).single());
  }

  /** null: no row of that id at that version (gone, or saved by someone else since). */
  async edit(id: string, w: { version: number; change: KnowledgeChange; by: string }) {
    const set = { ...w.change, version: w.version + 1, updated_by: w.by };
    return maybe(
      await this.db
        .from('crm_ai_knowledge')
        .update(set)
        .eq('id', id)
        .eq('version', w.version)
        .select(ITEM)
        .maybeSingle(),
    );
  }

  async remove(id: string, version: number): Promise<boolean> {
    const gone = rows(
      await this.db
        .from('crm_ai_knowledge')
        .delete()
        .eq('id', id)
        .eq('version', version)
        .select('id'),
    );
    return gone.length > 0;
  }

  /** -1 when there is no text yet; a new text goes after the last one. */
  private async lastPosition(): Promise<number> {
    const last = maybe(
      await this.db
        .from('crm_ai_knowledge')
        .select('position')
        .order('position', { ascending: false })
        .limit(1)
        .maybeSingle(),
    );
    return last?.position ?? -1;
  }

  async exists(id: string): Promise<boolean> {
    const found = maybe(
      await this.db.from('crm_ai_knowledge').select('id').eq('id', id).maybeSingle(),
    );
    return found !== null;
  }
}
