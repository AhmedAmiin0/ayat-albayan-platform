import type { SavedReply, SavedReplyScope } from '@ab/shared';

export interface ReplyEditorProps {
  /** null = a new reply in `scope`. */
  reply: SavedReply | null;
  scope: SavedReplyScope;
  onDone: () => void;
}
