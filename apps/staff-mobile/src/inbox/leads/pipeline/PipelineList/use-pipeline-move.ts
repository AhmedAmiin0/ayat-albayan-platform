import type { CrmPipelineMoveAsk } from '@ab/client-core';
import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard, PipelineMove, PipelineMoveKind } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { Platform } from 'react-native';
import { useLater } from '@/core/lib/later';
import { inTree, type TreeBase } from '@/core/nav/tree-base';
import { threadHref } from '@/inbox/thread/hooks/thread-cache';
import { pipelineMove } from '@/inbox/leads/pipeline/pipeline-api';
import { actionHref } from '@/inbox/leads/pipeline/pipeline-href';
import { movedText } from '@/inbox/leads/pipeline/pipeline-words';
import { sourceChanged } from '@/inbox/leads/pipeline/pipeline-source';
import type { PipelineClock, SourceWatch } from '@/inbox/leads/pipeline/pipeline.types';
import { moveErrorText, skippedConfirm } from './pipeline-list.helpers';
import { useMoveNotice } from '@/inbox/leads/pipeline/hooks';
import { useMoveSheet } from './use-move-sheet';

/** iOS presents one sheet at a time: a route opens once the sheet has slid away. */
const AFTER_SHEET_MS = Platform.OS === 'ios' ? 350 : 0;

interface MoveInput {
  base: TreeBase;
  clock: PipelineClock;
  /** Points the sheet's returnFocus at the card that takes the moved one's place. */
  onLeft: (card: PipelineCard) => void;
  /** 409 source_changed: the view reloads the source and says so itself. */
  watch: SourceWatch;
}

type Send = (card: PipelineCard, to: LeadStatus, confirmed: boolean) => void;
type Run = (card: PipelineCard, move: PipelineMove) => void;

/** What a pick does, by the server's answer: write, ask first, open a route, or nothing. */
const runners = (send: Send, ask: Run, open: Run): Readonly<Record<PipelineMoveKind, Run>> => ({
  free: (card, move) => send(card, move.stage, false),
  confirm: ask,
  action: open,
  refused: () => undefined,
  current: () => undefined,
});

/** The one write; every pipeline read is stale once it settles, refused or not. */
function useMoveWrite() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: pipelineMove.mutationFn,
    onSettled: (_r, _e, ask: CrmPipelineMoveAsk) =>
      Promise.all(
        pipelineMove.staleKeys(ask).map((queryKey) => client.invalidateQueries({ queryKey })),
      ),
  });
}

/** The move sheet's state and the one write; the card dims while it waits (no early move). */
export function usePipelineMove({ base, clock, onLeft, watch }: MoveInput) {
  const later = useLater(AFTER_SHEET_MS);
  const { notice, say } = useMoveNotice();
  const write = useMoveWrite();
  const { moving, show, answered, back } = useMoveSheet();
  /** A free pick closes the sheet at once, so the dimmed card shows the wait. */
  const sendClosed: Send = (card, to, confirmed) => {
    show(null);
    send(card, to, confirmed);
  };
  /** mutate()'s own callbacks run for the latest call only: each answer keeps its own here. */
  const send: Send = (card, to, confirmed) =>
    void write.mutateAsync({ id: card.lead_id, body: { from: card.stage, to, confirmed } }).then(
      (r) => {
        if (answered(card)) onLeft(card);
        say(movedText(card, r.stage));
      },
      (e: unknown) => {
        const confirm = skippedConfirm(e, to);
        watch(e);
        const own = answered(card, confirm);
        if ((!own || confirm === null) && !sourceChanged(e)) say(moveErrorText(e, to, clock));
      },
    );
  /** Closes the sheet first, then opens the route once it slid away (never under a sheet). */
  const go = (href: Href | null) => {
    show(null);
    if (href !== null) later(() => router.push(href));
  };
  const run = runners(
    sendClosed,
    (card, move) => show({ card, confirm: move }),
    (card, move) => go(actionHref({ base, card, move })),
  );
  const onCard = (step: Run) => (move: PipelineMove) => moving && step(moving.card, move);
  return {
    moving,
    notice,
    busyId: write.isPending ? write.variables.id : null,
    start: (card: PipelineCard) => show({ card, confirm: null }),
    close: () => show(null),
    back,
    pick: onCard((card, move) => run[move.kind](card, move)),
    confirm: onCard((card, move) => send(card, move.stage, true)),
    chat: (card: PipelineCard) =>
      go(card.phone === null ? null : inTree(base, threadHref(card.phone))),
  };
}
