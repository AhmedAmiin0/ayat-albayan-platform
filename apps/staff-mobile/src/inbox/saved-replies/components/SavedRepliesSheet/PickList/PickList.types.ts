import type { SavedReply, SavedReplyScope } from '@ab/shared';
import type { ListEmptyProps } from '@/inbox/saved-replies/components/SavedRepliesSheet/ListEmpty/ListEmpty.types';

export interface PickListProps {
  query: string;
  onSearch: (query: string) => void;
  tab: SavedReplyScope;
  onTab: (tab: SavedReplyScope) => void;
  shown: SavedReply[];
  onPick: (reply: SavedReply) => void;
  empty: ListEmptyProps;
}
