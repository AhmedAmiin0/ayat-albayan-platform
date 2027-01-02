import type { PipelineCard } from '@ab/shared';
import type {
  MoveFailed,
  MovingState,
  OutcomeRules,
  OutcomeStep,
  OutcomeToast,
} from './move.types';
import { FAILURE_STEP, withConfirm } from './move-words';

type Opened<C> = { card: C } | null;
interface Failed<C> {
  card: C;
  text: string;
}
type Rules<C, O extends { card: C }, F extends Failed<C>> = OutcomeRules<C, O, F>;

export const LEAD_OUTCOME: OutcomeRules<PipelineCard, MovingState, MoveFailed> = {
  idOf: (card) => card.lead_id,
  stepOf: (f) => FAILURE_STEP[f.failure.code],
  asked: (f) => ({ card: withConfirm(f.card, f), focusStage: f.to }),
};

export const isOpenOn = <C>(idOf: (card: C) => string, open: Opened<C>, card: C): boolean =>
  open !== null && idOf(open.card) === idOf(card);

/** The dialog after a failed move. One opened on another card meanwhile is left alone. */
export function dialogAfter<C, O extends { card: C }, F extends Failed<C>>(
  rules: Rules<C, O, F>,
  open: O | null,
  f: F,
): O | null {
  const own = isOpenOn(rules.idOf, open, f.card);
  const next: Readonly<Record<OutcomeStep, () => O | null>> = {
    confirm: () => (open === null || own ? rules.asked(f) : open),
    close: () => (own ? null : open),
    stay: () => open,
  };
  return next[rules.stepOf(f)]();
}

interface OutcomeAsk<O, F, T> {
  moving: O | null;
  failed: F | null;
  said: T | null;
}

/** Where a failed move is said: in its own card's dialog while that is open, else as a toast. */
export function outcomeOf<C, O extends { card: C }, F extends Failed<C>, S>(
  rules: Rules<C, O, F>,
  { moving, failed, said }: OutcomeAsk<O, F, OutcomeToast<S>>,
) {
  if (failed === null) return { error: null, toast: said };
  const toast: OutcomeToast<S> = { message: failed.text, tone: 'error', stage: null };
  if (!isOpenOn(rules.idOf, moving, failed.card)) return { error: null, toast };
  return { error: rules.stepOf(failed) === 'stay' ? failed.text : null, toast: null };
}
