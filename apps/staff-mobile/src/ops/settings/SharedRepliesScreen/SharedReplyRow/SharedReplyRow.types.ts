import type { SavedReply } from '@ab/shared';
import type { useSharedRepliesScreen } from '@/ops/settings/SharedRepliesScreen/use-shared-replies-screen';

export interface SharedReplyRowProps {
  reply: SavedReply;
  index: number;
  count: number;
  screen: ReturnType<typeof useSharedRepliesScreen>;
}
