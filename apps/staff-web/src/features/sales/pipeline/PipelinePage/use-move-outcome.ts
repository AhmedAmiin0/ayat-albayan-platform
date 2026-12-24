import type { PipelineCard } from '@ab/shared';
import { useState } from 'react';
import type { MoveFailed, MoveToast, MovingState } from './model/move.types';
import { dialogAfter, isOpenOn, outcomeOf } from './model/move-outcome';

/** The open dialog and what a move left behind; an answer touches only its own card's dialog. */
export function useMoveOutcome() {
  const [moving, setMoving] = useState<MovingState | null>(null);
  const [said, setSaid] = useState<MoveToast | null>(null);
  const [failed, setFailed] = useState<MoveFailed | null>(null);
  return {
    ...{ moving, ...outcomeOf({ moving, failed, said }) },
    show: (next: MovingState | null) => {
      setFailed(null);
      setMoving(next);
    },
    landed: (card: PipelineCard, toast: MoveToast) => {
      setMoving((open) => (isOpenOn(open, card.lead_id) ? null : open));
      setFailed(null);
      setSaid(toast);
    },
    fail: (f: MoveFailed) => {
      setFailed(f);
      setMoving((open) => dialogAfter(open, f));
    },
    retry: () => setFailed(null),
    dismissToast: () => {
      setFailed(null);
      setSaid(null);
    },
  };
}
