import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { motion } from '@ab/catalog';
import { useLater } from '@/core/lib/later';

/** How long the move notice stays under the list. */
const NOTICE_MS = 5_000;

/**
 * Spoken once the sheet has handed focus back (useSheetFocus waits motion.base), so moving the
 * focus does not cut it off; a live region alone is not read reliably when it first mounts.
 */
const SPEAK_AFTER_MS = motion.base + 150;

/** The line under the list after a move: said once, then gone after a few seconds. */
export function useMoveNotice() {
  const fade = useLater(NOTICE_MS);
  const speak = useLater(SPEAK_AFTER_MS);
  const [notice, setNotice] = useState<string | null>(null);
  const say = (text: string) => {
    setNotice(text);
    speak(() => AccessibilityInfo.announceForAccessibility(text));
    fade(() => setNotice(null));
  };
  return { notice, say };
}
