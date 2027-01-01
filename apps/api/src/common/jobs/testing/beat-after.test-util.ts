import { Logger } from '@nestjs/common';
import type { JobBeat } from '@ab/shared';
import { vi } from 'vitest';
import { jobBeats } from '@/common/jobs/beats';
import { ReportingLogger } from '@/common/telemetry/request-id';

interface TimedJob {
  onApplicationBootstrap: () => void;
  beforeApplicationShutdown: () => Promise<unknown>;
}

/**
 * A job's heartbeat after its first timed run, under main.ts's logger. Leaves fake timers on.
 * `name`: another beat than the job's own, e.g. one lane of it.
 */
export async function beatAfter(
  job: TimedJob,
  firstMs: number,
  name = job.constructor.name,
): Promise<JobBeat | undefined> {
  const logger = new ReportingLogger({ enabled: false, capture: vi.fn() });
  logger.setLogLevels([]);
  Logger.overrideLogger(logger);
  vi.useFakeTimers();
  job.onApplicationBootstrap();
  await vi.advanceTimersByTimeAsync(firstMs);
  const beat = jobBeats.list().find((b) => b.name === name);
  await job.beforeApplicationShutdown();
  return beat;
}
