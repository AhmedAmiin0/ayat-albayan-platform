import { Module } from '@nestjs/common';
import { loadEnv } from '@/config/env/env';
import { appRole, runsJobs } from '@/config/role/app-role';
import { WorkJob, WorkUpkeepJob } from './jobs';
import { RowsWorkQueue } from './queue';
import { WorkRepo } from './repo';
import { WorkTakers } from './takers';
import type { WorkDelivery } from './work-delivery.port';
import { deliveryFor } from './work-delivery.registry';
import { workKind } from './work.schemas';
import { WORK_DELIVERY, WORK_KINDS, WORK_QUEUE } from './work.tokens';

function delivery(store: WorkRepo): Promise<WorkDelivery> {
  const { WORK_DELIVERY: name, WORK_QUEUE_URL: queueUrl } = loadEnv();
  return deliveryFor(name, { store, queueUrl, fills: runsJobs(appRole()) });
}

/** A feature module imports it to register its x.taker.ts with WorkTakers or ask WORK_QUEUE. */
@Module({
  providers: [
    WorkRepo,
    { provide: WORK_KINDS, useValue: workKind.options },
    WorkTakers,
    { provide: WORK_DELIVERY, inject: [WorkRepo], useFactory: delivery },
    WorkJob,
    WorkUpkeepJob,
    { provide: WORK_QUEUE, useClass: RowsWorkQueue },
  ],
  exports: [WorkTakers, WORK_QUEUE],
})
export class WorkModule {}
