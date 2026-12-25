import type { GenderRuleView } from '@ab/settings';
import { useState } from 'react';

interface OtherNotes {
  /** Another message of the page stands. */
  isShown: boolean;
  drop: () => void;
}

/** The page's message after the rule was saved: only the newest message stands. */
export function useRuleNotice(others: OtherNotes) {
  const [saved, setSaved] = useState<GenderRuleView | null>(null);
  // A newer message took its place for good: it must not come back when that one goes.
  if (saved && others.isShown) setSaved(null);
  return {
    saved,
    show: (now: GenderRuleView) => {
      others.drop();
      setSaved(now);
    },
    dismiss: () => setSaved(null),
  };
}
