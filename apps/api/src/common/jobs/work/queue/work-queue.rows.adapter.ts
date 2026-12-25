import { errorMessage } from '@ab/core';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { z } from 'zod';
import { WorkJob } from '@/common/jobs/work/jobs';
import { WorkRepo } from '@/common/jobs/work/repo';
import { requestOf } from '@/common/jobs/work/spec';
import type { WorkQueue } from '@/common/jobs/work/work-queue.port';
import type { WorkLane } from '@/common/jobs/work/work.schemas';
import type { WorkFailedSince, WorkSpec } from '@/common/jobs/work/work.types';

/** Rows of work_items, and a kick of the job that takes them (an api process kicks the worker). */
@Injectable()
export class RowsWorkQueue implements WorkQueue {
  private readonly log = new Logger(RowsWorkQueue.name);

  constructor(
    @Inject(WorkRepo) private readonly store: Pick<WorkRepo, 'add' | 'failedSince'>,
    @Inject(WorkJob) private readonly job: Pick<WorkJob, 'kick'>,
  ) {}

  add<P extends z.ZodObject>(spec: WorkSpec<P>, payloads: readonly z.infer<P>[]): Promise<number> {
    if (payloads.length === 0) return Promise.resolve(0);
    return this.store.add(payloads.map((p) => requestOf(spec, p)));
  }

  failedSince(spec: WorkSpec, since: Omit<WorkFailedSince, 'kind'>): Promise<number> {
    return this.store.failedSince({ kind: spec.kind, ...since });
  }

  async look(lane: WorkLane): Promise<void> {
    try {
      await this.job.kick({ lane });
    } catch (e) {
      this.log.warn(`${lane}: not looked at now: ${errorMessage(e)}`);
    }
  }
}
