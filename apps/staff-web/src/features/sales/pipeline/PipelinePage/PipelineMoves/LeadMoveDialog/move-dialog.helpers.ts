import type { PipelineCard, PipelineMove } from '@ab/shared';
import type { Clock } from '@ab/web-kit';
import { t } from '@ab/web-kit';
import {
  actionTarget,
  reasonText,
  stageLabel,
  type PipelineBase,
} from '@/features/sales/pipeline/api';
import type { StageRowView } from './LeadMoveDialog.types';

const M = t.crm.pipeline.move;

const OPEN_WORDS = {
  book_trial: { wizard: M.openTrial, chat: M.openChat, note: M.movesItself, chatNote: M.chatTrial },
  subscribe: {
    wizard: M.openSubscribe,
    chat: M.openChat,
    note: M.movesItself,
    chatNote: M.chatSubscribe,
  },
} as const;

interface RowAsk {
  card: PipelineCard;
  base: PipelineBase;
  clock: Clock;
  now: Date;
}

function actionWords(move: PipelineMove, chat: boolean): Pick<StageRowView, 'opens' | 'note'> {
  const reason = move.reason === 'subscribe' ? 'subscribe' : 'book_trial';
  const words = OPEN_WORDS[reason];
  return chat
    ? { opens: words.chat, note: words.chatNote }
    : { opens: words.wizard, note: words.note };
}

/** Each of the 8 stages as the dialog shows it: a button, or a plain row with its reason. */
export function stageRows({ card, base, clock, now }: RowAsk): StageRowView[] {
  return card.moves.map((move) => {
    const label = stageLabel(move.stage);
    const plain = { key: move.stage, move, label, opens: null, note: null, target: null };
    if (move.kind === 'current') return { ...plain, text: M.current };
    if (move.kind === 'refused' && move.reason !== null)
      return { ...plain, text: reasonText({ reason: move.reason, at: move.at, clock, now }) };
    if (move.kind !== 'action') return { ...plain, text: null };
    const target = actionTarget({ move, card, base });
    return { ...plain, text: null, target, ...actionWords(move, target?.kind === 'chat') };
  });
}
