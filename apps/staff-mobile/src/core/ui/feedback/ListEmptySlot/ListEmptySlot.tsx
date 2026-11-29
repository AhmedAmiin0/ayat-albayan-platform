import type { ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';
import { t, useTheme } from '@ab/mobile-kit';
import { queryPhase, type QueryPhase } from '@/core/lib/query-phase';
import type { ListEmptySlotProps } from './ListEmptySlot.types';

/** A spinner while loading, the error after a failed first load, else `empty`. */
export function ListEmptySlot({ loaded, failed, empty, error }: ListEmptySlotProps) {
  const { color } = useTheme();
  const phase = queryPhase({ isError: failed, hasData: loaded, empty: true });
  const slots = { loading: null, error, empty, ready: empty } satisfies Record<
    QueryPhase,
    ReactNode
  >;
  if (phase === 'loading') {
    return (
      <ActivityIndicator
        accessibilityLabel={t.common.loading}
        color={color.lapis}
        style={{ paddingVertical: 32 }}
      />
    );
  }
  return slots[phase];
}
