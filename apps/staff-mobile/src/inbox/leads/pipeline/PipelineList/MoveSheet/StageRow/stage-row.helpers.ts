import { leadStatusStyle } from '@ab/money';
import { pipelineOpeningSchema, type PipelineMove, type PipelineOpening } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { reasonText, stageName } from '@/inbox/leads/pipeline/pipeline-words';
import type { PipelineClock } from '@/inbox/leads/pipeline/pipeline.types';
import type { StageRowWords } from './StageRow.types';

const P = t.crm.pipeline;

const OPEN_WORDS: Readonly<
  Record<PipelineOpening, (chat: boolean) => { label: string; hint: string }>
> = {
  book_trial: (chat) =>
    chat
      ? { label: P.move.openChat, hint: P.move.chatTrial }
      : { label: P.move.openTrial, hint: P.move.movesItself },
  subscribe: (chat) =>
    chat
      ? { label: P.move.openChat, hint: P.move.chatSubscribe }
      : { label: P.move.openSubscribe, hint: P.move.movesItself },
};

const names = (reason: PipelineMove['reason']): reason is PipelineOpening =>
  pipelineOpeningSchema.safeParse(reason).success;

/** An action this build cannot open (a newer server's word) is a closed row, not a dead button. */
const isOpening = (move: PipelineMove): move is PipelineMove & { reason: PipelineOpening } =>
  move.kind === 'action' && move.opens !== null && names(move.reason);

/** What a stage row says: a button label (and what it opens), or the reason it is closed. */
function rowWords(
  move: PipelineMove,
  clock: PipelineClock,
): { name: string; button: string | null; hint: string | null; why: string } {
  const name = stageName(move.stage);
  const why = move.kind === 'current' ? P.move.current : reasonText(move, clock);
  if (isOpening(move))
    return { name, why, ...toButton(OPEN_WORDS[move.reason](move.opens === 'chat')) };
  const open = move.kind === 'free' || (move.kind === 'confirm' && move.reason !== null);
  return { name, why, button: open ? name : null, hint: null };
}

const toButton = (w: { label: string; hint: string }) => ({ button: w.label, hint: w.hint });

/** A lead's stage row: its status mark and the words of the server's answer. */
export const leadStageRow = (move: PipelineMove, clock: PipelineClock): StageRowWords => ({
  id: move.stage,
  glyph: leadStatusStyle[move.stage].glyph,
  ...rowWords(move, clock),
});
