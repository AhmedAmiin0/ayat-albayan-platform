import { describe, expect, it, vi } from 'vitest';
import { JobGate } from '@/config/role/background-job/job-gate';

// docs/09 «Worker handover»: a worker's jobs run only while it holds the worker lease.

function deferred() {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

/** A job's own hooks, counting; `stop` resolves when `inFlight` (its run) ends. */
function fakeJob(inFlight: Promise<void> = Promise.resolve()) {
  const job = { started: 0, stopped: 0 };
  const hooks = {
    start: () => {
      job.started += 1;
    },
    stop: async () => {
      job.stopped += 1;
      await inFlight;
    },
  };
  return { job, hooks };
}

describe('JobGate', () => {
  it('a job added before the lease waits; the lease taken starts it', async () => {
    const gate = new JobGate();
    const { job, hooks } = fakeJob();
    gate.add(job, hooks);
    expect([gate.isOpen, job.started]).toEqual([false, 0]);
    await gate.open();
    expect([gate.isOpen, job.started]).toEqual([true, 1]);
  });

  it('a job added while the lease is held starts at once (inside its boot hook)', async () => {
    const gate = new JobGate();
    await gate.open();
    const { job, hooks } = fakeJob();
    gate.add(job, hooks);
    expect(job.started).toBe(1);
  });

  it('the lease lost: timers stop now, close settles only after the run in flight', async () => {
    const gate = new JobGate();
    const run = deferred();
    const { job, hooks } = fakeJob(run.promise);
    gate.add(job, hooks);
    await gate.open();
    let closed = false;
    const close = gate.close().then(() => {
      closed = true;
    });
    await vi.waitFor(() => expect(job.stopped).toBe(1));
    expect([gate.isOpen, closed]).toEqual([false, false]);
    run.resolve();
    await close;
    expect(closed).toBe(true);
  });

  it('the lease taken back during a stop: the job starts again only after that stop ended', async () => {
    const gate = new JobGate();
    const run = deferred();
    const { job, hooks } = fakeJob(run.promise);
    gate.add(job, hooks);
    await gate.open();
    void gate.close();
    const reopened = gate.open();
    await vi.waitFor(() => expect(job.stopped).toBe(1));
    expect(job.started).toBe(1);
    run.resolve();
    await reopened;
    expect([job.started, job.stopped, gate.isOpen]).toEqual([2, 1, true]);
  });

  it('end: a running job stops and never starts again', async () => {
    const gate = new JobGate();
    const { job, hooks } = fakeJob();
    gate.add(job, hooks);
    await gate.open();
    await gate.end(job);
    await gate.close();
    await gate.open();
    expect([job.started, job.stopped]).toEqual([1, 1]);
  });

  it('end: a job still waiting for the lease has nothing to stop and never starts', async () => {
    const gate = new JobGate();
    const { job, hooks } = fakeJob();
    gate.add(job, hooks);
    await gate.end(job);
    await gate.open();
    expect([job.started, job.stopped]).toEqual([0, 0]);
    await expect(gate.end({})).resolves.toBeUndefined();
  });

  it('a job whose start throws is logged; the others still start', async () => {
    const gate = new JobGate();
    const ok = fakeJob();
    const boom = () => {
      throw new Error('boom');
    };
    gate.add({}, { start: boom, stop: () => undefined });
    gate.add(ok.job, ok.hooks);
    await expect(gate.open()).resolves.toBeUndefined();
    expect(ok.job.started).toBe(1);
  });

  it('reset forgets the jobs and the lease (the app closed)', async () => {
    const gate = new JobGate();
    const { job, hooks } = fakeJob();
    gate.add(job, hooks);
    await gate.open();
    gate.reset();
    await gate.close();
    expect([gate.isOpen, job.stopped]).toEqual([false, 0]);
  });
});
