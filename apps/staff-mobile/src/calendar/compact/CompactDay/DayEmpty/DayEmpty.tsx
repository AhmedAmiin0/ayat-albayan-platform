import type { ReactElement } from 'react';
import { ActivityIndicator } from 'react-native';
import { EmptyState, ErrorState, space, t, useTheme } from '@ab/mobile-kit';
import type { DayEmptyKind } from '@/calendar/compact/CompactDay/CompactDay.types';
import type { DayEmptyProps } from './DayEmpty.types';

type Colors = ReturnType<typeof useTheme>['color'];

const VIEWS: Record<DayEmptyKind, (p: DayEmptyProps, color: Colors) => ReactElement> = {
  loading: (_, color) => (
    <ActivityIndicator
      accessibilityLabel={t.common.loading}
      color={color.lapis}
      style={{ paddingVertical: space[6] }}
    />
  ),
  error: (p) => <ErrorState message={p.errorMessage} onRetry={p.onRetry} />,
  empty: (p) => <EmptyState title={p.title} />,
};

/** An empty list: still loading, the read failed, or nothing on the day (or under the pill). */
export function DayEmpty(props: DayEmptyProps) {
  const { color } = useTheme();
  return VIEWS[props.kind](props, color);
}
