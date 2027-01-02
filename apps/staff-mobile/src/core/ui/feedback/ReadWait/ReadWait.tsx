import { EmptyState, ErrorState, SkeletonCard, space, t } from '@ab/mobile-kit';
import { View } from 'react-native';
import type { ReadWaitProps } from './ReadWait.types';

/** What stands where a read's answer will be. Only a failed read offers another try. */
export function ReadWait({ state, off, missing = off, onRetry }: ReadWaitProps) {
  return (
    <>
      {state === 'loading' ? (
        <View accessible accessibilityLabel={t.common.loading} style={{ gap: space[3] }}>
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : null}
      {state === 'failed' ? <ErrorState message={t.common.loadFailed} onRetry={onRetry} /> : null}
      {state === 'missing' ? <EmptyState title={missing} /> : null}
      {state === 'off' ? <EmptyState title={off} /> : null}
    </>
  );
}
