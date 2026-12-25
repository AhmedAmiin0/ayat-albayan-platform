import { Module } from '@nestjs/common';
import { loadEnv } from '@/config/env/env';
import { WorkJob, WorkUpkeepJob } from './jobs';
import { RowsWorkQueue } from './queue';
import { WorkRepo } from './repo';
import { WorkTakers } from './takers';
import { deliveryFor } from './work-delivery.registry';
import { workKind } from './work.schemas';
import { WORK_DELIVERY, WORK_KINDS, WORK_QUEUE } from './work.tokens';

/** A feature module imports it to register its x.taker.ts with WorkTakers or ask WORK_QUEUE. */
@Module({
  providers: [
    WorkRepo,
    { provide: WORK_KINDS, useValue: workKind.options },
    WorkTakers,
    {
      provide: WORK_DELIVERY,
      inject: [WorkRepo],
      useFactory: (store: WorkRepo) => deliveryFor(loadEnv().WORK_DELIVERY, { store }),
    },
    WorkJob,
    WorkUpkeepJob,
    { provide: WORK_QUEUE, useClass: RowsWorkQueue },
  ],
  exports: [WorkTakers, WORK_QUEUE],
})
export class WorkModule {}
