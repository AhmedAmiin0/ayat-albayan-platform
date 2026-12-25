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
import { CrmPipelineController } from './crm-pipeline.controller';

/** The sales pipeline (docs/77-crm-pipeline-plan): its own module behind the pipeline switch. */
@Module({
  imports: [CrmGateModule, FollowUpsModule, SalesModule],
  controllers: [CrmPipelineController],
  providers: [PipelineRepo, CardContextLoader, PipelineBoardService, PipelineMoveService],
})
export class PipelineModule {}
