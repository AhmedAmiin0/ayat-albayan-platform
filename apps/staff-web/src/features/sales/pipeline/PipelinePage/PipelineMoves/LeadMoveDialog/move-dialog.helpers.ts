import {
  pipelineOpeningSchema,
  type PipelineCard,
  type PipelineMove,
  type PipelineOpening,
} from '@ab/shared';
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

type RowRest = Omit<StageRowView, 'key' | 'move' | 'label'>;

const OPEN: RowRest = { text: null, opens: null, note: null, target: null };
const closed = (text: string): RowRest => ({ ...OPEN, text });

/** A reason this build does not know yet has no words: the stage stays closed, never a button. */
const closedText = (move: PipelineMove, ask: Pick<RowAsk, 'clock' | 'now'>): string =>
  move.reason === null ? '' : reasonText({ reason: move.reason, at: move.at, ...ask });

const isOpening = (reason: PipelineMove['reason']): reason is PipelineOpening =>
  pipelineOpeningSchema.safeParse(reason).success;

function actionWords(reason: PipelineOpening, chat: boolean): Pick<StageRowView, 'opens' | 'note'> {
  const words = OPEN_WORDS[reason];
  return chat
    ? { opens: words.chat, note: words.chatNote }
    : { opens: words.wizard, note: words.note };
}

/** Each of the 8 stages as the dialog shows it: a button, or a plain row with its reason. */
export function stageRows({ card, base, clock, now }: RowAsk): StageRowView[] {
  const rowOf: Readonly<Record<PipelineMove['kind'], (move: PipelineMove) => RowRest>> = {
    current: () => closed(M.current),
    refused: (move) => closed(closedText(move, { clock, now })),
    free: () => OPEN,
    confirm: (move) => (move.reason === null ? closed('') : OPEN),
    action: (move) => {
      const target = actionTarget({ move, card, base });
      if (target === null || !isOpening(move.reason)) return closed('');
      return { text: null, target, ...actionWords(move.reason, target.kind === 'chat') };
    },
  };
  return card.moves.map((move) => ({
    key: move.stage,
    move,
    label: stageLabel(move.stage),
    ...rowOf[move.kind](move),
  }));
}
