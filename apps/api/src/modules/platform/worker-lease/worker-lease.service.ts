import { randomUUID } from 'node:crypto';
import {
  Injectable,
  type OnApplicationShutdown,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { appRole, takesLease } from '@/config/role/app-role';
import { jobGate } from '@/config/role/background-job';
import { LeaseLoop } from './lease-loop';
import type { LeaseTiming } from './lease-loop.types';
import { WorkerLeaseRepo } from './worker-lease.repo';

/**
 * A worker killed without letting go blocks the next one for ttlMs at most; two renewals may go
 * unanswered before the jobs stop; the next worker starts them within waitMs of a release.
 */
const LEASE_TIMING: LeaseTiming = {
  ttlMs: 15_000,
  renewMs: 5_000,
  waitMs: 2_000,
  marginMs: 3_000,
};

/**
 * The worker lease's lifecycle (docs/09 «Worker handover»), in a worker only (takesLease). The
 * first ask is awaited before any job boots, so a free lease starts them with the app as before.
 * SIGTERM: Nest runs onModuleDestroy (never take it again), then every job's
 * beforeApplicationShutdown (timers stop, runs in flight awaited, the lease still renewed), then
 * onApplicationShutdown here: the lease goes back, and the next worker takes it within waitMs.
 */
@Injectable()
export class WorkerLease implements OnModuleInit, OnModuleDestroy, OnApplicationShutdown {
  private readonly holder = randomUUID();
  private readonly loop: LeaseLoop;

  constructor(repo: WorkerLeaseRepo) {
    this.loop = new LeaseLoop({
      take: () => repo.take(this.holder, LEASE_TIMING.ttlMs),
      release: () => repo.release(this.holder),
      gate: jobGate,
      timing: LEASE_TIMING,
    });
  }

  async onModuleInit(): Promise<void> {
    if (!takesLease(appRole())) return;
    await this.loop.start();
  }

  onModuleDestroy(): void {
    this.loop.seal();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.loop.stop();
    jobGate.reset();
  }
}
