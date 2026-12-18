import { Module } from '@nestjs/common';
import { WorkerLeaseRepo } from './worker-lease.repo';
import { WorkerLease } from './worker-lease.service';

/** One worker at a time runs the background jobs (docs/09 «Worker handover»). */
@Module({ providers: [WorkerLeaseRepo, WorkerLease] })
export class WorkerLeaseModule {}
