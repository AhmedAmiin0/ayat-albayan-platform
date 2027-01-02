import type { LeadStatus } from '@ab/catalog';
import type { PipelineCard } from '@ab/shared';
import type { Clock } from '@ab/web-kit';
import { t } from '@ab/web-kit';
import { fill, reasonText, stageLabel, type MoveFailure } from '@/features/sales/pipeline/api';

const E = t.crm.pipeline.errors;

interface WordsAsk {
  clock: Clock;
  now: Date;
}

const reasoned = (f: MoveFailure, ask: WordsAsk): string =>
  f.reason == null ? E.failed : reasonText({ reason: f.reason, at: f.at ?? null, ...ask });

const WORDS: Readonly<Record<MoveFailure['code'], (f: MoveFailure, ask: WordsAsk) => string>> = {
  stage_changed: (f) =>
    f.stage === undefined ? E.failed : fill(E.stage_changed, { stage: stageLabel(f.stage) }),
  move_refused: reasoned,
  needs_confirm: reasoned,
  not_your_lead: () => E.not_your_lead,
  gone: () => E.gone,
  failed: () => E.failed,
};

/** A refused or failed move in words (the 409 bodies, 404 and offline). */
export const failureText = (failure: MoveFailure, ask: WordsAsk): string =>
  WORDS[failure.code](failure, ask);

/**
 * What the page does after a failed move (docs/77 «Races»): ask the confirmation the server
 * names, close and say why when the card moved or is gone (the board reloads), else stay.
 */
export const FAILURE_STEP: Readonly<Record<MoveFailure['code'], 'confirm' | 'close' | 'stay'>> = {
  needs_confirm: 'confirm',
  stage_changed: 'close',
  gone: 'close',
  move_refused: 'stay',
  not_your_lead: 'stay',
  failed: 'stay',
};

/** The card with the server's own answer for `to`: a 409 is judged on fresher facts. */
export const withConfirm = (card: PipelineCard, f: { to: LeadStatus; failure: MoveFailure }) => ({
  ...card,
  moves: card.moves.map((m) =>
    m.stage === f.to
      ? {
          stage: f.to,
          kind: 'confirm' as const,
          reason: f.failure.reason ?? null,
          at: f.failure.at ?? null,
          opens: null,
        }
      : m,
  ),
});

/**
 * Focus after a move: the moved card on screen, else the next of the old stage, else its head. A
 * dialog opened on another card while the move was on its way keeps the focus.
 */
export function focusAfterMove(ids: readonly string[]): void {
  setTimeout(() => {
    if (document.activeElement?.closest('[role="dialog"]')) return;
    const el = ids.map((id) => document.getElementById(id)).find((found) => found !== null);
    el?.focus();
  }, 0);
}
