import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, one, rows } from '@/common/db/errors';
import type { AnswerRow, AnswerWrite, UseRow } from './store.types';

const ANSWER = 'id, mode, conversation_id, asked_by, state, text, sources, reason';

/** crm_ai_answers: one row per draft or trial; the service role writes, RLS shuts others out. */
@Injectable()
export class AnswersRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async byRequest(requestId: string): Promise<AnswerRow | null> {
    return maybe(
      await this.db.from('crm_ai_answers').select(ANSWER).eq('request_id', requestId).maybeSingle(),
    );
  }

  async byId(id: string): Promise<AnswerRow | null> {
    return maybe(await this.db.from('crm_ai_answers').select(ANSWER).eq('id', id).maybeSingle());
  }

  async add(w: AnswerWrite): Promise<AnswerRow> {
    const row = {
      mode: w.mode,
      conversation_id: w.conversationId,
      for_message_id: w.forMessageId,
      asked_by: w.askedBy,
      request_id: w.requestId,
      state: w.state,
      text: w.text,
      sources: [...w.sources],
      reason: w.reason,
      tokens_in: w.tokensIn,
      tokens_out: w.tokensOut,
    };
    return one(await this.db.from('crm_ai_answers').insert(row).select(ANSWER).single());
  }

  async setState(id: string, state: 'sent' | 'changed' | 'refused'): Promise<void> {
    rows(await this.db.from('crm_ai_answers').update({ state }).eq('id', id).select('id'));
  }

  async use(from: string, to: string): Promise<UseRow | null> {
    const found = rows(await this.db.rpc('crm_ai_answers_use', { p_from: from, p_to: to }));
    return found[0] ?? null;
  }

  async purge(): Promise<number> {
    const { data, error } = await this.db.rpc('crm_ai_answers_purge');
    if (error) throw new Error(`crm_ai_answers_purge failed: ${error.code}`);
    return data;
  }
}
