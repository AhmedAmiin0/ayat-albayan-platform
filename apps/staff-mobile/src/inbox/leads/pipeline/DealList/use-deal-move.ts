import type { CrmDealCalls } from '@ab/client-core';
import type { DealCard, PipelineRef } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { dealMove } from '@/inbox/leads/pipeline/deal-api';
import { dealMovedText, dealTitle } from '@/inbox/leads/pipeline/deal-words';
import { sourceChanged } from '@/inbox/leads/pipeline/pipeline-source';
import type { SourceWatch } from '@/inbox/leads/pipeline/pipeline.types';
import { useAnsweredSheet, useMoveNotice } from '@/inbox/leads/pipeline/hooks';
import { dealMoveError, stageName } from './deal-list.helpers';

type MoveAsk = Parameters<CrmDealCalls['move']>[0];

interface DealMoveInput {
  stages: readonly PipelineRef[];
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
  const sheet = useAnsweredSheet<DealCard, { card: DealCard }>((card) => card.deal_id);
  const moving = sheet.moving?.card ?? null;
  const landed = (card: DealCard) => (r: { stage_id: string }) => {
    if (sheet.answered(card)) onLeft(card);
    say(dealMovedText(dealTitle(card), stageName(stages, r.stage_id)));
  };
  const failed = (e: unknown) => {
    watch(e);
    if (!sourceChanged(e)) say(dealMoveError(e, stages));
  };
  // mutate()'s own callbacks run for the latest call only; a second pick must not mute the first.
  const send = (card: DealCard, to: string) =>
    void write
      .mutateAsync({ id: card.deal_id, body: { from: card.stage_id, to } })
      .then(landed(card), failed);
  return {
    moving,
    notice,
    say,
    busyId: write.isPending ? write.variables.id : null,
    start: (card: DealCard) => sheet.show({ card }),
    close: () => sheet.show(null),
    pick: (to: string) => {
      sheet.show(null);
      if (moving !== null) send(moving, to);
    },
  };
}
