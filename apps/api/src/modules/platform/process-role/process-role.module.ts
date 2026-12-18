import { Module } from '@nestjs/common';
import { WorkerLeaseModule } from '@/modules/platform/worker-lease';
import { ConfigReloadJob } from './config-reload.job';
import { InternalJobsController } from './jobs.controller';

/**
 * The worker's internal kick route, its config reload and its lease (docs/09 «Two API copies + one
 * worker», «Worker handover»).
 */
@Module({
  imports: [WorkerLeaseModule],
  controllers: [InternalJobsController],
  providers: [ConfigReloadJob],
})
export class ProcessRoleModule {}
