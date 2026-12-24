import type { LeadStatus } from '@ab/catalog';
import type { PipelineBoard, PipelineCard } from '@ab/shared';
import { t } from '@ab/web-kit';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { fill, spokenName, stageLabel, type ActionTarget } from '@/features/sales/pipeline/api';
import type { MoveToast, MovingState } from './model/move.types';
import { FAILURE_STEP, focusAfterMove, withConfirm } from './model/move-words';
import { dropOf } from './model/pipeline-page.helpers';
import { useMoveRequest, type MoveFailed } from './use-move-request';
import { useRegister } from './use-register';

interface MoveAsk {
  now: Date;
  onScreen: (stage: LeadStatus) => readonly PipelineCard[];
}

interface StepTools {
  open: (moving: MovingState | null) => void;
  tell: (text: string) => void;
  setError: (text: string) => void;
  dialogOpen: boolean;
}

/** After a failed move: ask the server's confirmation, close and say why, or stay and say why. */
const failureSteps = ({ open, tell, setError, dialogOpen }: StepTools) => ({
  confirm: (f: MoveFailed) => open({ card: withConfirm(f.card, f), focusStage: f.to }),
  close: (f: MoveFailed) => {
    open(null);
    tell(f.text);
  },
  stay: (f: MoveFailed) => {
    setError(f.text);
    if (!dialogOpen) tell(f.text);
  },
});

/** The dialog, the drop and what follows a move: the toast, focus, the register dialog. */
export function usePipelineMove({ now, onScreen }: MoveAsk) {
  const navigate = useNavigate();
  const register = useRegister();
  const [moving, setMoving] = useState<MovingState | null>(null);
  const [toast, setToast] = useState<MoveToast | null>(null);
  const [error, setError] = useState<string | null>(null);
  const onMoved = (card: PipelineCard, to: LeadStatus, focus: readonly string[]) => {
    setMoving(null);
    const words = { name: spokenName(card), stage: stageLabel(to) };
    setToast({ message: fill(t.crm.pipeline.move.moved, words), tone: 'info', stage: to });
    focusAfterMove(focus);
  };
  const tell = (text: string) => setToast({ message: text, tone: 'error', stage: null });
  const steps = failureSteps({ open: setMoving, tell, setError, dialogOpen: moving !== null });
  const onFailed = (f: MoveFailed) => steps[FAILURE_STEP[f.failure.code]](f);
  const request = useMoveRequest({ now, onScreen, onMoved, onFailed });
  const open = (card: PipelineCard, focusStage: LeadStatus | null = null) => {
    setError(null);
    setMoving({ card, focusStage });
  };
  const drop = (board: PipelineBoard | undefined, d: { to: LeadStatus; id: string }) => {
    const asked = dropOf(board, d);
    if (asked?.kind === 'free') request.move(asked.card, d.to, false);
    else if (asked !== null && asked.kind !== 'current') open(asked.card, d.to);
  };
  const act = (target: ActionTarget) => {
    if (target.kind === 'register') register.openFor(moving?.card ?? null);
    else
      void navigate(
        target.kind === 'wizard' ? { to: target.to, search: target.search } : target.link,
      );
    setMoving(null);
  };
  const moveTo = (stage: LeadStatus, confirmed: boolean) => {
    setError(null);
    if (moving !== null) request.move(moving.card, stage, confirmed);
  };
  return {
    ...{ moving, toast, error, pendingId: request.pendingId, open, drop, act, moveTo },
    registering: register.registering,
    closeRegister: register.close,
    close: () => setMoving(null),
    dismissToast: () => setToast(null),
  };
}
