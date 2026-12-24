import type { DealBoard, DealCard } from '@ab/shared';
import { t } from '@ab/web-kit';
import { useCrmWrite } from '@/features/messaging/contacts';
import { dealFailureOf, dealMove, dealTitle, fill, isolated } from '@/features/sales/pipeline/api';
import { focusAfterMove } from '@/features/sales/pipeline/PipelinePage/model/move-words';
import { useMoveOutcome } from '@/features/sales/pipeline/PipelinePage/use-move-outcome';
import type { DealFailed, DealMoving } from './DealPipeline.types';
import { DEAL_OUTCOME } from './deal-outcome';
import { dealFailureText, stageName } from './deal-pipeline.helpers';

interface MoveAsk {
  board: DealBoard | undefined;
  /** The deals of a stage now on screen, for «the next card of the old stage». */
  onScreen: (stage: string) => readonly DealCard[];
}

const nextOf = (cards: readonly DealCard[], id: string): string =>
  cards[cards.findIndex((c) => c.deal_id === id) + 1]?.deal_id ?? '';

/**
 * The move dialog, the drop and what follows: free within the pipeline, no confirm. The deal
 * reads are stale once a move settles; focus lands on what the board shows after it. An answer
 * touches only its own deal's dialog, and every answer is said.
 */
export function useDealMove({ board, onScreen }: MoveAsk) {
  const write = useCrmWrite(dealMove);
  const out = useMoveOutcome<DealCard, DealMoving, DealFailed, string>(DEAL_OUTCOME);
  const move = (card: DealCard, to: string) => {
    const focus = [card.deal_id, nextOf(onScreen(card.stage_id), card.deal_id)]
      .map((id) => `pipeline-card-${id}`)
      .concat(`pipeline-stage-${card.stage_id}`);
    const landed = () => {
      const words = { title: isolated(dealTitle(card)), stage: isolated(stageName(board, to)) };
      out.landed(card, {
        message: fill(t.crm.pipeline.deals.moved, words),
        tone: 'info',
        stage: to,
      });
      focusAfterMove(focus);
    };
    const failed = (e: unknown) => {
      const failure = dealFailureOf(e);
      out.fail({ text: dealFailureText(failure, board), failure, card });
    };
    out.retry();
    // mutate()'s own callbacks run for the latest call only; a second move must not mute the first.
    void write
      .mutateAsync({ id: card.deal_id, body: { from: card.stage_id, to } })
      .then(landed, failed);
  };
  const drop = (to: string, id: string) =>
    board?.stages
      .flatMap((s) => s.cards)
      .filter((c) => c.deal_id === id && c.stage_id !== to)
      .forEach((c) => move(c, to));
  const moving = out.moving?.card ?? null;
  const pendingId = write.isPending ? write.variables.id : null;
  return {
    ...{ moving, toast: out.toast, error: out.error, drop, pendingId },
    pending: pendingId !== null && moving?.deal_id === pendingId,
    open: (card: DealCard) => out.show({ card }),
    moveTo: (to: string) => moving !== null && move(moving, to),
    close: () => out.show(null),
    say: out.say,
    dismissToast: out.dismissToast,
  };
}
