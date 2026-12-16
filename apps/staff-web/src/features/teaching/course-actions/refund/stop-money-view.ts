import {
  mayLowerOwe,
  offeredRefund,
  stopMoney,
  type StopMoney,
  type StopMoneyState,
} from '@ab/client-core';
import type { CourseStopPreview, StopRefund } from '@ab/shared';

/** The sheet's money part: the choice, what it asks and its summary. */
export interface StopMoneyView {
  state: StopMoneyState;
  set: (patch: Partial<StopMoneyState>) => void;
  /** Null when not offered (no key, nothing paid, or unreadable). */
  breakdown: StopRefund | null;
  money: StopMoney | null;
  /** Zero or custom amounts need subscriptions.refund on this student (mayLowerOwe). */
  mayLower: boolean;
}

interface ViewInput {
  preview: CourseStopPreview | undefined;
  state: StopMoneyState;
  /** subscriptions.refund on this student. */
  holds: boolean;
}

/** Uses the same rules as mobile (@ab/client-core); the form holds the choice. */
export function stopMoneyView({ preview, state, holds }: ViewInput): Omit<StopMoneyView, 'set'> {
  const breakdown = offeredRefund(holds, preview?.refund);
  return {
    state,
    breakdown,
    money: preview ? stopMoney({ state, preview, breakdown }) : null,
    mayLower: mayLowerOwe(holds, preview),
  };
}
