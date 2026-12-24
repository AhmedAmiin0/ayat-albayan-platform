import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard } from '@ab/shared';
import { useClock } from '@ab/web-kit';
import { useCrmWrite } from '@/features/messaging/contacts';
import { moveFailureOf, pipelineMove, type MoveFailure } from '@/features/sales/pipeline/api';
import { failureText } from './model/move-words';

interface RequestAsk {
  now: Date;
  /** The cards on screen, by stage, for «the next card of the old stage». */
  onScreen: (stage: LeadStatus) => readonly PipelineCard[];
  onMoved: (card: PipelineCard, to: LeadStatus, focus: readonly string[]) => void;
  onFailed: (failed: MoveFailed) => void;
}

/** A move that did not land: the worded reason, the server's answer and what was asked. */
export interface MoveFailed {
  text: string;
  failure: MoveFailure;
  card: PipelineCard;
  to: LeadStatus;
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
    write.mutate(
      { id: card.lead_id, body: { from: card.stage, to, confirmed } },
      {
        onSuccess: () => onMoved(card, to, focus),
        onError: (e) => {
          const failure = moveFailureOf(e);
          onFailed({ text: failureText(failure, { clock, now }), failure, card, to });
        },
      },
    );
  };
  return { move, pendingId: write.isPending ? write.variables.id : null };
}
