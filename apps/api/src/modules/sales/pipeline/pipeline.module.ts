import { Module } from '@nestjs/common';
import { FollowUpsModule } from '@/modules/messaging/follow-ups';
import { CrmGateModule } from '@/modules/messaging/numbers';
import { SalesModule } from '@/modules/sales/sales';
import {
  CardContextLoader,
  PipelineBoardService,
  PipelineMoveService,
  PipelineRepo,
} from '@/modules/sales/pipeline/board';
import { PipelineSource } from '@/modules/sales/pipeline/common';
import {
  DealAccess,
  DealBoardService,
  DealLookupService,
  DealPeople,
  DealRepo,
  DealWriteService,
} from '@/modules/sales/pipeline/deals';
import {
  PipelineSourceService,
  PipelinesRepo,
  PipelinesService,
} from '@/modules/sales/pipeline/pipelines';
import { CrmDealsController } from './crm-deals.controller';
import { CrmPipelineController } from './crm-pipeline.controller';
import { CrmPipelinesController } from './crm-pipelines.controller';

const DEALS = [DealRepo, DealAccess, DealPeople, DealBoardService, DealLookupService];
const PIPELINES = [PipelinesRepo, PipelinesService, PipelineSourceService];

/**
 * The sales pipeline (docs/77-crm-pipeline-plan): its own module behind the pipeline switch, on
 * lead statuses or on custom pipelines and deals, as crm_pipeline_source says.
 */
@Module({
  imports: [CrmGateModule, FollowUpsModule, SalesModule],
  controllers: [CrmPipelineController, CrmDealsController, CrmPipelinesController],
  providers: [
    ...[PipelineRepo, CardContextLoader, PipelineBoardService, PipelineMoveService],
    ...[PipelineSource, ...DEALS, DealWriteService, ...PIPELINES],
  ],
})
export class PipelineModule {}
