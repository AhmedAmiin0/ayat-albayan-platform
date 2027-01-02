import { useState } from 'react';
import type { OutcomeRules, OutcomeToast } from './model/move.types';
import { dialogAfter, isOpenOn, outcomeOf } from './model/move-outcome';

/**
 * The open dialog and what a move left behind; an answer touches only its own card's dialog.
 * Leads and deals share it through their rules.
 */
export function useMoveOutcome<C, O extends { card: C }, F extends { card: C; text: string }, S>(
  rules: OutcomeRules<C, O, F>,
) {
  const [moving, setMoving] = useState<O | null>(null);
  const [said, setSaid] = useState<OutcomeToast<S> | null>(null);
  const [failed, setFailed] = useState<F | null>(null);
  const say = (toast: OutcomeToast<S> | null) => {
    setFailed(null);
    setSaid(toast);
  };
  return {
    ...{ moving, ...outcomeOf(rules, { moving, failed, said }) },
    show: (next: O | null) => {
      setFailed(null);
      setMoving(next);
    },
    landed: (card: C, toast: OutcomeToast<S>) => {
      setMoving((open) => (isOpenOn(rules.idOf, open, card) ? null : open));
      say(toast);
    },
    fail: (f: F) => {
      setFailed(f);
      setMoving((open) => dialogAfter(rules, open, f));
    },
    retry: () => setFailed(null),
    say,
    dismissToast: () => say(null),
  };
}
