import type { CrmDealCalls } from '@ab/client-core';
import type { DealCard } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { dealMove } from '@/inbox/leads/pipeline/deal-api';
import { dealMovedText } from '@/inbox/leads/pipeline/deal-words';
import { sourceChanged } from '@/inbox/leads/pipeline/pipeline-source';
import type { SourceWatch } from '@/inbox/leads/pipeline/pipeline.types';
import { useMoveNotice } from '@/inbox/leads/pipeline/hooks';
import { dealMoveError, stageName } from './deal-list.helpers';
import type { DealStageRef } from './DealList.types';

type MoveAsk = Parameters<CrmDealCalls['move']>[0];

interface DealMoveInput {
  stages: readonly DealStageRef[];
  watch: SourceWatch;
  /** Points the sheet's returnFocus at the card that takes the moved one's place. */
  onLeft: (card: DealCard) => void;
}

/** The one write; the deal reads are stale once it settles, refused or not (a 409 reloads). */
function useDealMoveWrite() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: dealMove.mutationFn,
    onSettled: (_r, _e, ask: MoveAsk) =>
      Promise.all(
        dealMove.staleKeys(ask).map((queryKey) => client.invalidateQueries({ queryKey })),
      ),
  });
}

/**
 * The move sheet of a deal: every stage of its pipeline is free, so a pick closes the sheet and
 * writes at once; the card dims until the server answers (no early move).
 */
export function useDealMove({ stages, watch, onLeft }: DealMoveInput) {
  const { notice, say } = useMoveNotice();
  const write = useDealMoveWrite();
  const [moving, setMoving] = useState<DealCard | null>(null);
  const send = (card: DealCard, to: string) =>
    write.mutate(
      { id: card.deal_id, body: { from: card.stage_id, to } },
      {
        onSuccess: (r) => {
          onLeft(card);
          say(dealMovedText(card.title, stageName(stages, r.stage_id)));
        },
        onError: (e) => {
          watch(e);
          if (!sourceChanged(e)) say(dealMoveError(e, stages));
        },
      },
    );
  return {
    moving,
    notice,
    say,
    busyId: write.isPending ? write.variables.id : null,
    start: (card: DealCard) => setMoving(card),
    close: () => setMoving(null),
    pick: (to: string) => {
      setMoving(null);
      if (moving !== null) send(moving, to);
    },
  };
}
