import type { SavedReply } from '@ab/shared';
import type { EditorFile } from '@/inbox/saved-replies/editor/ReplyFileField';

/** The reply's saved attachment as the editor's starting file. */
export const savedFile = (reply: SavedReply | null): EditorFile =>
  reply?.attachment ? { name: reply.attachment.name } : null;
