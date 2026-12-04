import type { SavedReply } from '@ab/shared';
import type { ReactNode } from 'react';

export interface SavedRepliesSheetProps {
  onClose: () => void;
  /** Fills the composer; nothing is sent. */
  onPick: (reply: SavedReply) => void;
  /** Shown in the same Modal since iOS presents one at a time. */
  form?: ReactNode;
}
