import type { SavedReply } from '@ab/shared';

export interface ReplyEditing {
  /** null: a new reply. */
  reply: SavedReply | null;
}
