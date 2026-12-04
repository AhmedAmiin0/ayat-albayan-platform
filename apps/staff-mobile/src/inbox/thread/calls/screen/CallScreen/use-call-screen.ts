import { callClock, callStatusText } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { useSyncExternalStore } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CallScreenProps } from './CallScreen.types';

/** The clock ticks only while the call is active. */
export function useCallScreen({ row, phase }: Pick<CallScreenProps, 'row' | 'phase'>) {
  const insets = useSafeAreaInsets();
  const subscribe = phase === 'active' ? callClock.subscribe : callClock.still;
  const now = useSyncExternalStore(subscribe, callClock.read);
  const status = callStatusText(phase, { row, now, text: t.calls });
  return { insets, status };
}
