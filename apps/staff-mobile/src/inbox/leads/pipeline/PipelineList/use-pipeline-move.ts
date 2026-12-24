import type { CrmPipelineMoveAsk } from '@ab/client-core';
import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard, PipelineMove, PipelineMoveKind } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { useLater } from '@/core/lib/later';
import { inTree, type TreeBase } from '@/core/nav/tree-base';
import { threadHref } from '@/inbox/thread/hooks/thread-cache';
import { pipelineMove } from '@/inbox/leads/pipeline/pipeline-api';
import { actionHref } from '@/inbox/leads/pipeline/pipeline-href';
import { movedText } from '@/inbox/leads/pipeline/pipeline-words';
import type { PipelineClock } from '@/inbox/leads/pipeline/pipeline.types';
import { moveErrorText, skippedConfirm } from './pipeline-list.helpers';

/** iOS presents one sheet at a time: a route opens once the sheet has slid away. */
const AFTER_SHEET_MS = Platform.OS === 'ios' ? 350 : 0;
/** How long the move notice stays under the list. */
const NOTICE_MS = 5_000;

interface Moving {
  card: PipelineCard;
  confirm: PipelineMove | null;
}

interface MoveInput {
  base: TreeBase;
  clock: PipelineClock;
  /** Points the sheet's returnFocus at the card that takes the moved one's place. */
  onLeft: (card: PipelineCard) => void;
}

/** Notice's live region already speaks on Android; iOS needs the announcement. */
const announce = (text: string): void => {
  if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
};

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
export function usePipelineMove({ base, clock, onLeft }: MoveInput) {
  const later = useLater(AFTER_SHEET_MS);
  const fade = useLater(NOTICE_MS);
  const write = useMoveWrite();
  const [moving, setMoving] = useState<Moving | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const say = (text: string) => {
    setNotice(text);
    announce(text);
    fade(() => setNotice(null));
  };
  /** A free pick closes the sheet at once, so the dimmed card shows the wait. */
  const sendClosed: Send = (card, to, confirmed) => {
    setMoving(null);
    send(card, to, confirmed);
  };
  const send: Send = (card, to, confirmed) =>
    write.mutate(
      { id: card.lead_id, body: { from: card.stage, to, confirmed } },
      {
        onSuccess: (r) => {
          onLeft(card);
          setMoving(null);
          say(movedText(card, r.stage));
        },
        onError: (e) => {
          const confirm = skippedConfirm(e, to);
          setMoving(confirm === null ? null : { card, confirm });
          if (confirm === null) say(moveErrorText(e, to, clock));
        },
      },
    );
  /** Closes the sheet first, then opens the route once it slid away (never under a sheet). */
  const go = (href: Href | null) => {
    setMoving(null);
    if (href !== null) later(() => router.push(href));
  };
  const run = runners(
    sendClosed,
    (card, move) => setMoving({ card, confirm: move }),
    (card, move) => go(actionHref({ base, card, move })),
  );
  const onCard = (step: Run) => (move: PipelineMove) => moving && step(moving.card, move);
  return {
    moving,
    notice,
    busyId: write.isPending ? write.variables.id : null,
    start: (card: PipelineCard) => setMoving({ card, confirm: null }),
    close: () => setMoving(null),
    back: () => setMoving((m) => (m === null ? null : { ...m, confirm: null })),
    pick: onCard((card, move) => run[move.kind](card, move)),
    confirm: onCard((card, move) => send(card, move.stage, true)),
    chat: (card: PipelineCard) =>
      go(card.phone === null ? null : inTree(base, threadHref(card.phone))),
  };
}
