import type { LeadStatus } from '@ab/catalog';
import { t, useClock } from '@ab/web-kit';
import { useState } from 'react';
import { fill, reasonText, spokenName } from '@/features/sales/pipeline/api';
import type { MoveDialogProps, StageRowView } from './MoveDialog.types';
import { stageRows } from './move-dialog.helpers';

const P = t.crm.pipeline;

const confirmOf = (props: MoveDialogProps, stage: LeadStatus | null) =>
  props.card.moves.find((m) => m.stage === stage && m.kind === 'confirm' && m.reason !== null) ??
  null;

/** Focus once the step has rendered (the clicked button is gone by then). */
const focusLater = (selector: string): void => {
  setTimeout(() => document.querySelector<HTMLElement>(selector)?.focus(), 0);
};

/** The stages worded, the confirm shown in place of the list, and what each pick does. */
export function useMoveDialog(props: MoveDialogProps) {
  const clock = useClock();
  const [confirming, setConfirming] = useState(() => confirmOf(props, props.focusStage));
  const pick = (row: StageRowView) => {
    if (row.move.kind === 'confirm') {
      setConfirming(row.move);
      focusLater('[data-move-confirm] button');
    } else if (row.target !== null) props.onAction(row.target);
    else props.onMove(row.move.stage, false);
  };
  const confirmText =
    confirming?.reason == null
      ? null
      : reasonText({ reason: confirming.reason, at: confirming.at, clock, now: props.now });
  return {
    title: fill(P.move.title, { name: spokenName(props.card) }),
    locked: props.card.locked === null ? null : P.locked[props.card.locked],
    rows: stageRows({ card: props.card, base: props.base, clock, now: props.now }),
    confirming,
    confirmText,
    pick,
    back: () => {
      focusLater(`[data-move-stage="${confirming?.stage ?? ''}"] button`);
      setConfirming(null);
    },
    confirm: () => confirming !== null && props.onMove(confirming.stage, true),
  };
}
