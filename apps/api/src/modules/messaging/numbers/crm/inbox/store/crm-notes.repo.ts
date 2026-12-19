import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type { CrmNoteRow, CrmNoteWrite } from './store.types';

const NOTE = 'id, conversation_id, author_id, body, mentions, created_at, edited_at';
/** A chat's notes, oldest first (conversation_notes_conversation_idx); a chat has a few. */
const NOTES_MAX = 200;

/** conversation_notes: written by crm_inbox_add_note with its event (migration 140). */
@Injectable()
export class CrmNotesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(conversationId: string): Promise<CrmNoteRow[]> {
    return rows(
      await this.db
        .from('conversation_notes')
        .select(NOTE)
        .eq('conversation_id', conversationId)
        .is('deleted_at', null)
        .order('created_at')
        .limit(NOTES_MAX),
    );
  }

  async note(id: string): Promise<CrmNoteRow | null> {
    return maybe(
      await this.db
        .from('conversation_notes')
        .select(NOTE)
        .eq('id', id)
        .is('deleted_at', null)
        .maybeSingle(),
    );
  }

  async add(w: CrmNoteWrite): Promise<{ id: string; created_at: string }> {
    const added = rows(
      await this.db.rpc('crm_inbox_add_note', {
        p_conversation: w.conversationId,
        p_author: w.authorId,
        p_body: w.body,
        p_mentions: [...w.mentions],
      }),
    );
    const first = added[0];
    if (!first) throw new Error('crm_inbox_add_note returned no row');
    return first;
  }
}
