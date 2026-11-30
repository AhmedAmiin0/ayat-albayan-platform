import type { SavedReply, SavedReplyAttachment } from '@ab/shared';

export interface StagedFile {
  replyId: string;
  file: SavedReplyAttachment;
  /** Minted once at staging: every retry of this file's send reuses it (rule 8). */
  requestId: string;
}

/** One prop carries all three so the slash list and the sheet reach the same draft. */
export interface ReplyFill {
  (text: string, reply: SavedReply): void;
  ask: (reply: SavedReply) => void;
  asking: SavedReply | null;
}
