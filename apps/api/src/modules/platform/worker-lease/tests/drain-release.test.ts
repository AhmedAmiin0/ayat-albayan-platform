import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { jobGate } from '@/config/role/background-job';
import { stopOnSignals } from '@/config/role/drain/drain';
import { WorkerLeaseModule, WorkerLeaseRepo } from '@/modules/platform/worker-lease';

const steps: string[] = [];

/** The database's answers; the release settles a tick late, so only an awaited one comes first. */
const repo = {
  take: () => Promise.resolve(true),
  release: () =>
    new Promise<void>((done) => {
      setImmediate(() => {
        steps.push('released');
        done();
      });
    }),
};

async function bootWorker(): Promise<NestFastifyApplication> {
  vi.stubEnv('APP_ROLE', 'worker');
  const mod = await Test.createTestingModule({ imports: [WorkerLeaseModule] })
    .overrideProvider(WorkerLeaseRepo)
    .useValue(repo)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  return app;
}

afterEach(() => {
  jobGate.reset();
  vi.unstubAllEnvs();
});

// enableDrain (main.ts) hands SIGTERM to stopOnSignals with close = app.close() and exit =
// process.exit: the lease must be back before the process ends (docs/09 «Worker handover»).
describe('SIGTERM on a worker, through the drain', () => {
  it('releases the worker lease inside app.close(), before the exit', async () => {
    const app = await bootWorker();
    expect(jobGate.isOpen).toBe(true);
    const exited = new Promise<number>((exit) => {
      stopOnSignals({
        state: { draining: false },
        drainMs: 0,
        wait: () => Promise.resolve(),
        close: () => app.close(),
        exit: (code) => {
          steps.push(`exit ${code}`);
          exit(code);
        },
        listen: (onSignal) => onSignal(),
      });
    });
    await expect(exited).resolves.toBe(0);
    expect(steps).toEqual(['released', 'exit 0']);
    expect(jobGate.isOpen).toBe(false);
  });
});
