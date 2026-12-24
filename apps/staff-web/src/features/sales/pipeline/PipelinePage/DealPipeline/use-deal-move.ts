import type { DealBoard, DealCard } from '@ab/shared';
import { t } from '@ab/web-kit';
import { useState } from 'react';
import { useCrmWrite } from '@/features/messaging/contacts';
import { dealFailureOf, dealMove, dealTitle, fill, isolated } from '@/features/sales/pipeline/api';
import { focusAfterMove } from '@/features/sales/pipeline/PipelinePage/model/move-words';
import type { DealToast } from './DealPipeline.types';
import { DEAL_FAILURE_CLOSES, dealFailureText, stageName } from './deal-pipeline.helpers';

interface MoveAsk {
  board: DealBoard | undefined;
  /** The deals of a stage now on screen, for «the next card of the old stage». */
  onScreen: (stage: string) => readonly DealCard[];
}

const nextOf = (cards: readonly DealCard[], id: string): string =>
  cards[cards.findIndex((c) => c.deal_id === id) + 1]?.deal_id ?? '';

/**
 * The move dialog, the drop and what follows: free within the pipeline, no confirm. The deal
 * reads are stale once a move settles; focus lands on what the board shows after it.
 */
export function useDealMove({ board, onScreen }: MoveAsk) {
  const write = useCrmWrite(dealMove);
  const [moving, setMoving] = useState<DealCard | null>(null);
  const [toast, setToast] = useState<DealToast | null>(null);
  const [error, setError] = useState<string | null>(null);
  const move = (card: DealCard, to: string) => {
    const focus = [card.deal_id, nextOf(onScreen(card.stage_id), card.deal_id)]
      .map((id) => `pipeline-card-${id}`)
      .concat(`pipeline-stage-${card.stage_id}`);
    setError(null);
    write.mutate(
      { id: card.deal_id, body: { from: card.stage_id, to } },
      {
        onSuccess: () => {
          setMoving(null);
          const words = { title: isolated(dealTitle(card)), stage: isolated(stageName(board, to)) };
          setToast({ message: fill(t.crm.pipeline.deals.moved, words), tone: 'info', stage: to });
          focusAfterMove(focus);
        },
        onError: (e) => {
          const failure = dealFailureOf(e);
          const text = dealFailureText(failure, board);
          const closes = moving === null || DEAL_FAILURE_CLOSES[failure.code];
          setError(closes ? null : text);
          setToast(closes ? { message: text, tone: 'error', stage: null } : null);
          if (closes) setMoving(null);
        },
      },
    );
  };
  const drop = (to: string, id: string) =>
    board?.stages
      .flatMap((s) => s.cards)
      .filter((c) => c.deal_id === id && c.stage_id !== to)
      .forEach((c) => move(c, to));
  return {
    ...{ moving, toast, error, drop },
    pendingId: write.isPending ? write.variables.id : null,
    open: (card: DealCard) => {
      setError(null);
      setMoving(card);
    },
    moveTo: (to: string) => moving !== null && move(moving, to),
    close: () => setMoving(null),
    notify: (message: string) => setToast({ message, tone: 'info', stage: null }),
    dismissToast: () => setToast(null),
  };
}
