import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import type { ChatTextRow } from './store.types';

const MESSAGE =
  'id, direction, body, media_mime, template_key, marker:interactive_payload->>type, created_at';
/** Room for markers and files between the ten text messages that may be sent. */
const RECENT_MAX = 40;

/** The chat as the answers may read it: who it is with, and its latest messages. */
@Injectable()
export class AnswersChatRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async kind(conversationId: string): Promise<string> {
    const { data, error } = await this.db.rpc('crm_answers_chat_kind', {
      p_conversation: conversationId,
    });
    if (error) throw new Error(`crm_answers_chat_kind failed: ${error.code}`);
    return data;
  }

  /** Newest first (messages_conversation_created_idx); not deleted for everyone, not hidden. */
  async recent(conversationId: string): Promise<ChatTextRow[]> {
    return rows(
      await this.db
        .from('messages')
        .select(MESSAGE)
        .eq('conversation_id', conversationId)
        .is('deleted_at', null)
        .is('hidden_at', null)
        .order('created_at', { ascending: false })
        .limit(RECENT_MAX),
    );
  }
}
