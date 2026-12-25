import { nextFollowUpAt, type PipelineFamily, type PipelineTrial } from '@ab/shared';
import { pipelineFamilySchema } from '@ab/shared';
import type { FollowUpStage, MoveFacts } from '@/modules/sales/pipeline/move';
import { trialState } from '@/modules/sales/pipeline/trial';
import type { CardContext, PipelineCardRow } from './board.types';

const familyOf = (row: PipelineCardRow): PipelineFamily =>
  pipelineFamilySchema.catch('none').parse(row.family);

/** When the next automatic follow-up would go out were the lead in `stage`; null = none. */
function followUpIn(row: PipelineCardRow, ctx: CardContext, stage: FollowUpStage): string | null {
  if (ctx.timing === null) return null;
  return nextFollowUpAt({ ...row, status: stage }, ctx.timing.hours)?.toISOString() ?? null;
}

/** The card's trial and the facts every move of it is judged on, at the server's `now`. */
export function factsOf(
  row: PipelineCardRow,
  ctx: CardContext,
): { facts: MoveFacts; trial: PipelineTrial } {
  const trial = trialState(ctx.trials.get(row.lead_id) ?? [], ctx.now);
  const facts: MoveFacts = {
    family: familyOf(row),
    subscribed: row.subscribed,
    trial: trial.state,
    trialAt: trial.state === 'ahead' ? trial.starts_at : null,
    followUpAt: {
      interested_no_slot: followUpIn(row, ctx, 'interested_no_slot'),
      no_reply: followUpIn(row, ctx, 'no_reply'),
    },
  };
  return { facts, trial };
}
