import { useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { useLater } from '@/core/lib/later';

/** How long the move notice stays under the list. */
const NOTICE_MS = 5_000;

/** Notice's live region already speaks on Android; iOS needs the announcement. */
const announce = (text: string): void => {
  if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
};

/** The notice under the list after a move or a refusal, read out on iOS, gone after a while. */
export function useMoveNotice() {
  const fade = useLater(NOTICE_MS);
  const [notice, setNotice] = useState<string | null>(null);
  return {
    notice,
    say: (text: string) => {
      setNotice(text);
      announce(text);
      fade(() => setNotice(null));
    },
  };
}
