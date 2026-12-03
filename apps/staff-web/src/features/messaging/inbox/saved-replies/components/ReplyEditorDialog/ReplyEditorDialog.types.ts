import type { SavedReply, SavedReplyScope } from '@ab/shared';

export interface ReplyEditorDialogProps {
  /** null = a new reply in `scope`. */
  reply: SavedReply | null;
  scope: SavedReplyScope;
  onClose: () => void;
}
