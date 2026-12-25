import type { PipelineFamily, PipelineOpens } from '@ab/shared';
import type { RouteOwner as PipelineBase } from '@ab/catalog';
import type { OpensAnswer, OpensInput } from './board-move.types';

// docs/77-crm-pipeline-plan «What an action opens». A family always opens the chat: every
// booking creates or links a family, and a second new student would move a commission
// (students.brought_by). No family: the admin's wizard; for sales the register dialog, or the
// chat for a subscription.

type Reason = OpensInput['reason'];

const NO_FAMILY: Record<PipelineBase, Record<Reason, PipelineOpens>> = {
  admin: { book_trial: 'wizard', subscribe: 'wizard' },
  sales: { book_trial: 'register', subscribe: 'chat' },
};

const opensOf = (family: PipelineFamily, base: PipelineBase, reason: Reason): PipelineOpens =>
  family === 'family' ? 'chat' : NO_FAMILY[base][reason];

const refused = (reason: 'no_number' | 'no_right'): OpensAnswer => ({
  kind: 'refused',
  reason,
  opens: null,
});

/** What an action opens for this viewer, or why it cannot open. */
export function moveOpens({ reason, family, viewer }: OpensInput): OpensAnswer {
  if (!viewer.inbox) return refused('no_number');
  const opens = opensOf(family, viewer.base, reason);
  return opens === 'wizard' && !viewer.booking
    ? refused('no_right')
    : { kind: 'action', reason, opens };
}
