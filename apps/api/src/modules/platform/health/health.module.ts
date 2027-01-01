import { Module } from '@nestjs/common';
import type { CacheStore } from '@/common/infra/cache/cache-store';
import { CACHE_STORE } from '@/common/infra/cache/shared-cache';
import { BeatReader, BeatsModule, jobBeats } from '@/common/jobs/beats';
import { StorageOpsModule } from '@/common/storage/probe';
import { AppLinksModule } from '@/modules/platform/app-links';
import { HealthController } from './health.controller';
import {
  GivenUpAlerts,
  GivenUpJob,
  GivenUpRepo,
  GivenUpWorkListener,
  JobsStatusController,
  JobWatchJob,
  StaleAlerts,
  WATCH_SOURCE,
} from './jobs';
import { readinessDeps } from './readiness.deps';
import { ReadinessRepo } from './readiness.repo';
import { READINESS_DEPS, ReadinessService } from './readiness.service';
import { ReadyController } from './ready.controller';

/**
 * /health (liveness, the load balancer's), /ready (readiness: deploy gate, uptime monitor) and the
 * background jobs' heartbeats: GET /admin/jobs and the bell alerts for a stale job and for given-up
 * events and work. AppLinksModule rides along: app.module is at its line cap and both are public
 * probes read by outside services.
 */
@Module({
  imports: [StorageOpsModule, BeatsModule, AppLinksModule],
  controllers: [HealthController, ReadyController, JobsStatusController],
  providers: [
    ReadinessRepo,
    {
      provide: READINESS_DEPS,
      inject: [ReadinessRepo, CACHE_STORE, BeatReader],
      useFactory: (repo: ReadinessRepo, store: CacheStore, reader: BeatReader) =>
        readinessDeps({ repo, store, reader }),
    },
    ReadinessService,
    StaleAlerts,
    { provide: WATCH_SOURCE, useValue: { book: jobBeats, now: Date.now } },
    JobWatchJob,
    GivenUpRepo,
    GivenUpAlerts,
    GivenUpJob,
    GivenUpWorkListener,
  ],
})
export class HealthModule {}
