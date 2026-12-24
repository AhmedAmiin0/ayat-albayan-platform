import { Logger } from '@nestjs/common';
import type { AppRole } from '@/config/role/app-role';
import { jobGate } from './job-gate';
import type { RoleJobs } from './job-gate.types';

const log = new Logger('BackgroundJob');

/** A kick that reached a worker without the lease: the holder's own poll picks the work up. */
function skipped(name: string): Promise<void> {
  log.log(`${name}: kick skipped, this worker does not hold the worker lease`);
  return Promise.resolve();
}

/** What a `taker` runs: only the job whose rows any number of processes may share. */
const HEAVY = new Set(['work']);
const nothing = (): undefined => undefined;

/**
 * The one switch of the process roles (docs/09 «Two API copies + one worker»). `api` runs no job
 * and sends a kick to the worker. `worker` runs them only while it holds the worker lease
 * (job-gate.ts, docs/09 «Worker handover»). `taker` runs the heavy work without the lease and sends
 * any other kick to the worker. `all` runs them without the lease: one process (local
 * dev, tests, e2e) has no second job runner to exclude, and its boot must not reach the database.
 */
export const ROLE_JOBS: Record<AppRole, RoleJobs> = {
  api: {
    boot: nothing,
    shutdown: nothing,
    kick: (_run, elsewhere) => elsewhere(),
  },
  worker: {
    boot: (job, hooks) => jobGate.add(job, hooks),
    shutdown: (job) => jobGate.end(job),
    kick: (run, _elsewhere, name) => (jobGate.isOpen ? run() : skipped(name)),
  },
  taker: {
    boot: (_job, hooks, name) => (HEAVY.has(name) ? hooks.start() : nothing()),
    shutdown: (_job, hooks, name) => (HEAVY.has(name) ? hooks.stop() : nothing()),
    kick: (run, elsewhere, name) => (HEAVY.has(name) ? run() : elsewhere()),
  },
  all: {
    boot: (_job, hooks) => hooks.start(),
    shutdown: (_job, hooks) => hooks.stop(),
    kick: (run) => run(),
  },
};
