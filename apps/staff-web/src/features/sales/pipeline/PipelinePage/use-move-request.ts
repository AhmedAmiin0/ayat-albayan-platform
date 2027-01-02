import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard } from '@ab/shared';
import { useClock } from '@ab/web-kit';
import { useCrmWrite } from '@/features/messaging/contacts';
import { moveFailureOf, pipelineMove } from '@/features/sales/pipeline/api';
import type { MoveFailed } from './model/move.types';
import { failureText } from './model/move-words';

interface RequestAsk {
  now: Date;
  /** The cards on screen, by stage, for «the next card of the old stage». */
  onScreen: (stage: LeadStatus) => readonly PipelineCard[];
  onMoved: (card: PipelineCard, to: LeadStatus, focus: readonly string[]) => void;
  onFailed: (failed: MoveFailed) => void;
}

const nextOf = (cards: readonly PipelineCard[], id: string): string =>
  cards[cards.findIndex((c) => c.lead_id === id) + 1]?.lead_id ?? '';

/**
 * The one move request. The card dims until the server answers; the pipeline reads are stale once
 * it settles, before `onMoved` runs, so focus lands on what the board shows after the move.
 */
export function useMoveRequest({ now, onScreen, onMoved, onFailed }: RequestAsk) {
  const clock = useClock();
  const write = useCrmWrite(pipelineMove);
  const move = (card: PipelineCard, to: LeadStatus, confirmed: boolean) => {
    const focus = [
      `pipeline-card-${card.lead_id}`,
      `pipeline-card-${nextOf(onScreen(card.stage), card.lead_id)}`,
      `pipeline-stage-${card.stage}`,
    ];
    const failed = (e: unknown) => {
      const failure = moveFailureOf(e);
      onFailed({ text: failureText(failure, { clock, now }), failure, card, to });
    };
    // mutate()'s own callbacks run for the latest call only; a second drag must not mute the first.
    void write
      .mutateAsync({ id: card.lead_id, body: { from: card.stage, to, confirmed } })
      .then(() => onMoved(card, to, focus), failed);
  };
  return { move, pendingId: write.isPending ? write.variables.id : null };
}
