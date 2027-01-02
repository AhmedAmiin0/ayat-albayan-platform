import type { MoveFailed, MoveToast, MovingState } from './move.types';
import { FAILURE_STEP, withConfirm } from './move-words';

type Open = MovingState | null;
type Step = (typeof FAILURE_STEP)[keyof typeof FAILURE_STEP];

export const isOpenOn = (open: Open, leadId: string): boolean => open?.card.lead_id === leadId;

/** The dialog after a failed move. One opened on another card meanwhile is left alone. */
const NEXT_DIALOG: Readonly<Record<Step, (open: Open, f: MoveFailed) => Open>> = {
  confirm: (open, f) =>
    open === null || isOpenOn(open, f.card.lead_id)
      ? { card: withConfirm(f.card, f), focusStage: f.to }
      : open,
  close: (open, f) => (isOpenOn(open, f.card.lead_id) ? null : open),
  stay: (open) => open,
};

export const dialogAfter = (open: Open, f: MoveFailed): Open =>
  NEXT_DIALOG[FAILURE_STEP[f.failure.code]](open, f);

interface OutcomeAsk {
  moving: Open;
  failed: MoveFailed | null;
  said: MoveToast | null;
}

/** Where a failed move is said: in its own card's dialog while that is open, else as a toast. */
export function outcomeOf({ moving, failed, said }: OutcomeAsk) {
  if (failed === null) return { error: null, toast: said };
  const toast: MoveToast = { message: failed.text, tone: 'error', stage: null };
  if (!isOpenOn(moving, failed.card.lead_id)) return { error: null, toast };
  return { error: FAILURE_STEP[failed.failure.code] === 'stay' ? failed.text : null, toast: null };
}
