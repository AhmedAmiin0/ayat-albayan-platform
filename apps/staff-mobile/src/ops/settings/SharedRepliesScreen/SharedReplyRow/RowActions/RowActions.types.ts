import type { SavedReply } from '@ab/shared';

export interface RowActionsProps {
  reply: SavedReply;
  first: boolean;
  last: boolean;
  busy: boolean;
  onMove: (d: 'up' | 'down') => void;
  onDelete: () => void;
}
