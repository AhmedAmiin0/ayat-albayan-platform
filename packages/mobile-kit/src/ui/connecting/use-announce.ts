import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { t } from '../../lib/i18n/i18n';
import type { BarPhase } from './bar-phase';

const SPOKEN: Partial<Record<BarPhase, () => string>> = {
  connecting: () => t.mobile.connection.connecting,
  connected: () => t.mobile.connection.connected,
};

/** iOS has no live regions: say each message once (Android's liveRegion on the card speaks it). */
export function useAnnounce(phase: BarPhase) {
  useEffect(() => {
    const words = Platform.OS === 'ios' ? SPOKEN[phase]?.() : undefined;
    if (words) AccessibilityInfo.announceForAccessibility(words);
  }, [phase]);
}
