import type { SavedReply } from '@ab/shared';

export type MoveDirection = 'up' | 'down';

export interface SavedReplyRowProps {
  reply: SavedReply;
  first: boolean;
  last: boolean;
  /** saved_replies.manage: order and action cells. */
  manage: boolean;
  /** A move is in flight: both arrows wait. */
  moving: boolean;
  onMove: (direction: MoveDirection) => void;
  onEdit: (reply: SavedReply) => void;
  onDelete: (reply: SavedReply) => void;
}
