import { ActivityIndicator } from 'react-native';
import { EmptyState, t, useTheme } from '@ab/mobile-kit';
import type { PendingBodyProps } from './PendingBody.types';

/** A loaded list without the teacher says «not found»; until then a spinner. */
export function PendingBody({ loaded }: PendingBodyProps) {
  const { color } = useTheme();
  if (loaded) return <EmptyState title={t.common.notFound} />;
  return (
    <ActivityIndicator
      accessibilityLabel={t.common.loading}
      color={color.lapis}
      style={{ paddingVertical: 32 }}
    />
  );
}
