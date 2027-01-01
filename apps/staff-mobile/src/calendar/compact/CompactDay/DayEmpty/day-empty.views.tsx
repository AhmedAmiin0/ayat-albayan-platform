import type { ReactElement } from 'react';
import { ActivityIndicator } from 'react-native';
import { EmptyState, ErrorState, space, t, type useTheme } from '@ab/mobile-kit';
import type { DayEmptyKind } from '@/calendar/compact/CompactDay/CompactDay.types';
import type { DayEmptyProps } from './DayEmpty.types';

type Colors = ReturnType<typeof useTheme>['color'];

/** What an empty compact day shows for each state. */
export const DAY_EMPTY_VIEWS: Record<
  DayEmptyKind,
  (p: DayEmptyProps, color: Colors) => ReactElement
> = {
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
