import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { t } from '../../lib/i18n/i18n';
import type { BarPhase } from './bar-phase';

const say = (message: string) => AccessibilityInfo.announceForAccessibility(message);

/** iOS has no live regions: say each message once (Android's liveRegion on the card speaks it). */
export function useBarAnnounce(phase: BarPhase) {
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    if (phase === 'connecting') say(t.mobile.connection.connecting);
    if (phase === 'connected') say(t.mobile.connection.connected);
  }, [phase]);
}
