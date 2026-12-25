import { Logger } from '@nestjs/common';
import type { JobBeat } from '@ab/shared';
import { vi } from 'vitest';
import { jobBeats } from '@/common/jobs/beats';
import { ReportingLogger } from '@/common/telemetry/request-id';

interface TimedJob {
  onApplicationBootstrap: () => void;
  beforeApplicationShutdown: () => Promise<unknown>;
}

/** A job's heartbeat after its first timed run, under main.ts's logger. Leaves fake timers on. */
export async function beatAfter(job: TimedJob, firstMs: number): Promise<JobBeat | undefined> {
  const logger = new ReportingLogger({ enabled: false, capture: vi.fn() });
  logger.setLogLevels([]);
  Logger.overrideLogger(logger);
  vi.useFakeTimers();
  job.onApplicationBootstrap();
  await vi.advanceTimersByTimeAsync(firstMs);
  const beat = jobBeats.list().find(({ name }) => name === job.constructor.name);
  await job.beforeApplicationShutdown();
  return beat;
}
