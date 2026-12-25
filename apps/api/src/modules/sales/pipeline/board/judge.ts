import type { LeadStatus, Permission } from '@ab/catalog';
import type { PipelineMove, PipelineMoveReason } from '@ab/shared';
import { boardMove, moveOpens, type MoveFacts } from '@/modules/sales/pipeline/move';
import type { PipelineViewer } from './board.types';

interface JudgeInput {
  from: LeadStatus;
  to: LeadStatus;
  facts: MoveFacts;
  viewer: PipelineViewer;
}

type Opening = 'book_trial' | 'subscribe';

const isOpening = (reason: PipelineMoveReason | null): reason is Opening =>
  reason === 'book_trial' || reason === 'subscribe';

const holds = (viewer: PipelineViewer, key: Permission): boolean => viewer.keys.includes(key);

/** boardMove, then what an action opens for this viewer: the answer one stage of a card holds. */
export function judge({ from, to, facts, viewer }: JudgeInput): PipelineMove {
  const answer = boardMove(from, to, facts);
  const { reason } = answer;
  if (answer.kind !== 'action' || !isOpening(reason)) return { stage: to, ...answer, opens: null };
  const opened = moveOpens({
    reason,
    family: facts.family,
    viewer: {
      base: viewer.base,
      inbox: holds(viewer, 'inbox.read'),
      booking: holds(viewer, 'booking.write'),
    },
  });
  return { stage: to, at: null, ...opened };
}
