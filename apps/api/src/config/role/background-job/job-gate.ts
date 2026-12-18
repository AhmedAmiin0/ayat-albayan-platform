import { errorMessage } from '@ab/core';
import { Logger } from '@nestjs/common';
import type { JobHooks } from './job-gate.types';

type JobState = 'waiting' | 'running' | 'ended';

interface Entry {
  hooks: JobHooks;
  state: JobState;
}

const log = new Logger('JobGate');

/** Only a running job has timers to stop and a run in flight to wait for. */
const ON_END: Record<JobState, (hooks: JobHooks) => unknown> = {
  running: (hooks) => hooks.stop(),
  waiting: () => undefined,
  ended: () => undefined,
};

const failed = (e: unknown): void => {
  log.error(`a job's start or stop failed: ${errorMessage(e)}`);
};

/**
 * A worker runs its jobs only while it holds the worker lease (docs/09 «Worker handover»):
 * WorkerLease opens the gate when it takes the lease and closes it when the lease is lost. Opens
 * and closes run one after the other, so a job never starts again while its stop is under way.
 */
export class JobGate {
  private readonly jobs = new Map<object, Entry>();
  private held = false;
  private settled: Promise<void> = Promise.resolve();

  get isOpen(): boolean {
    return this.held;
  }

  /** A worker job's boot: it starts now while the lease is held, else once it is taken. */
  add(job: object, hooks: JobHooks): unknown {
    const entry: Entry = { hooks, state: 'waiting' };
    this.jobs.set(job, entry);
    return this.held ? this.start(entry) : undefined;
  }

  /** The lease was taken: every waiting job starts. */
  open(): Promise<void> {
    this.held = true;
    return this.queue(() => this.each('waiting', (e) => this.start(e)));
  }

  /** The lease was lost: no new pass starts; settles once every run in flight has ended. */
  close(): Promise<void> {
    this.held = false;
    return this.queue(() => this.each('running', (e) => this.halt(e)));
  }

  /** The job's shutdown (SIGTERM): it never starts again; a running one stops, its run awaited. */
  async end(job: object): Promise<unknown> {
    await this.settled;
    const entry = this.jobs.get(job);
    if (!entry) return undefined;
    const was = entry.state;
    entry.state = 'ended';
    return ON_END[was](entry.hooks);
  }

  /** The app closed: its jobs are forgotten (tests boot many apps in one process). */
  reset(): void {
    this.jobs.clear();
    this.held = false;
    this.settled = Promise.resolve();
  }

  private start(entry: Entry): unknown {
    entry.state = 'running';
    return entry.hooks.start();
  }

  private halt(entry: Entry): unknown {
    entry.state = 'waiting';
    return entry.hooks.stop();
  }

  /** Every job in `state` at once; one that throws is logged and never holds the others back. */
  private async each(state: JobState, act: (entry: Entry) => unknown): Promise<void> {
    const picked = [...this.jobs.values()].filter((e) => e.state === state);
    await Promise.all(picked.map((e) => Promise.resolve().then(() => act(e)).catch(failed)));
  }

  private queue(step: () => Promise<void>): Promise<void> {
    this.settled = this.settled.then(step);
    return this.settled;
  }
}

/** The process's one gate: @BackgroundJob wraps classes at load time, before any DI. */
export const jobGate = new JobGate();
