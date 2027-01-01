import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * iOS VoiceOver does not read a live region that appears: the room's step line is announced once
 * it shows (Android reads the polite live region by itself); `said` changes to say it again.
 */
export function useAnnounce(message: string, said = 0) {
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AccessibilityInfo.announceForAccessibility(message);
  }, [message, said]);
}
