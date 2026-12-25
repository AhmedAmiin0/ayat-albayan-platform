import type { PipelineRow } from '@ab/shared';
import type { StagesActions } from '@/features/sales/pipeline/StagesPage/StagesPage.types';

export interface PipelineBlockProps {
  pipeline: PipelineRow;
  first: boolean;
  last: boolean;
  actions: StagesActions;
}
