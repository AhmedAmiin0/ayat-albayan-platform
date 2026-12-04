import { View } from 'react-native';
import { ErrorState, t } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import type { RepliesEmptyProps } from './RepliesEmpty.types';

/** A failed read offers a retry; otherwise loading, or no shared reply yet. */
export function RepliesEmpty({ replies }: RepliesEmptyProps) {
  if (replies.isError) return <ErrorState onRetry={() => void replies.refetch()} />;
  return (
    <View style={{ paddingVertical: 16 }}>
      <Note>{replies.isPending ? t.common.loading : t.savedReplies.emptyShared}</Note>
    </View>
  );
}
