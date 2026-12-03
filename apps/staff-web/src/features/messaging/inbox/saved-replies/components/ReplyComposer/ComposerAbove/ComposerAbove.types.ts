import type { SavedReply } from '@ab/shared';
import type { RepliesPicker } from '@/features/messaging/inbox/saved-replies/hooks/use-replies-picker';
import type { Staged } from '@/features/messaging/inbox/saved-replies/lib/staged-store';

export interface ComposerAboveProps {
  picker: RepliesPicker;
  listId: string;
  dialogs: {
    add: () => void;
    edit: (reply: SavedReply) => void;
    remove: (reply: SavedReply) => void;
  };
  staged: Staged | null;
  pending: boolean;
  onRemove: () => void;
  onRetry: () => void;
}
