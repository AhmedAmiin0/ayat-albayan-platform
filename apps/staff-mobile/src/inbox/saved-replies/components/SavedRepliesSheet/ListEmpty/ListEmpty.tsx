import { View } from 'react-native';
import { t, ErrorState } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import type { ListEmptyProps } from './ListEmpty.types';

export function ListEmpty({ failed, pending, line, onRetry }: ListEmptyProps) {
  if (failed) return <ErrorState onRetry={onRetry} />;
  return (
    <View style={{ gap: 4, padding: 16 }}>
      <Note>{pending ? t.common.loading : line}</Note>
      {pending ? null : <Note>{t.savedReplies.slashHint}</Note>}
    </View>
  );
}
