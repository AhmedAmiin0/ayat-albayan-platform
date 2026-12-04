import type { useSharedRepliesScreen } from '@/ops/settings/SharedRepliesScreen/use-shared-replies-screen';

export interface RepliesEmptyProps {
  replies: ReturnType<typeof useSharedRepliesScreen>['replies'];
}
