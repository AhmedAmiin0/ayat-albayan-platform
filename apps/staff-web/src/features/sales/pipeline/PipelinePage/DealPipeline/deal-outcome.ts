import type { DealCard } from '@ab/shared';
import type { DealFailure } from '@/features/sales/pipeline/api';
import type {
  OutcomeRules,
  OutcomeStep,
} from '@/features/sales/pipeline/PipelinePage/model/move.types';
import type { DealFailed, DealMoving } from './DealPipeline.types';

/**
 * After a failed deal move (docs/77 «Races»), as for leads: the deal moved, went or its stage went,
 * so its dialog closes, the board reloads and a toast says why; anything else stays in the dialog.
 */
const DEAL_FAILURE_STEP: Readonly<Record<DealFailure['code'], OutcomeStep>> = {
  stage_changed: 'close',
  gone: 'close',
  stage_missing: 'close',
  source_changed: 'close',
  failed: 'stay',
  pipeline_missing: 'stay',
  stage_not_empty: 'stay',
  pipeline_not_empty: 'stay',
  pipeline_in_use: 'stay',
  name_taken: 'stay',
  contacts_required: 'stay',
};

/** A deal answer touches only its own deal's dialog; a deal move never asks to confirm. */
export const DEAL_OUTCOME: OutcomeRules<DealCard, DealMoving, DealFailed> = {
  idOf: (card) => card.deal_id,
  stepOf: (f) => DEAL_FAILURE_STEP[f.failure.code],
  asked: (f) => ({ card: f.card }),
};
