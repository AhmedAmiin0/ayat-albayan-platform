import { Injectable } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { stopOnSignals } from '@/config/role/drain/drain';

const steps: string[] = [];

/** Stands for the clients the hooks close (Redis, Chromium) and the flushes they run. */
@Injectable()
class Hooked {
  onModuleDestroy(): void {
    steps.push('onModuleDestroy');
  }
  beforeApplicationShutdown(): void {
    steps.push('beforeApplicationShutdown');
  }
  onApplicationShutdown(): void {
    steps.push('onApplicationShutdown');
  }
}

async function boot(): Promise<NestFastifyApplication> {
  const mod = await Test.createTestingModule({ providers: [Hooked] }).compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  const fastify = app.getHttpAdapter().getInstance();
  fastify.addHook('onClose', (_instance, done) => {
    steps.push('http closed');
    done();
  });
  await app.init();
  return app;
}

describe('the drain with a real Nest app', () => {
  it('runs no shutdown hook before the drain ends, then every hook in order', async () => {
    const app = await boot();
    let endDrain = (): void => undefined;
    const drained = new Promise<void>((done) => {
      endDrain = done;
    });
    const exited = new Promise<number>((exit) => {
      stopOnSignals({
        state: { draining: false },
        drainMs: 8_000,
        wait: () => drained,
        close: () => app.close(),
        exit,
        listen: (onSignal) => onSignal(),
      });
    });
    await new Promise((tick) => setImmediate(tick));
    expect(steps).toEqual([]);
    endDrain();
    await expect(exited).resolves.toBe(0);
    expect(steps).toEqual([
      'onModuleDestroy',
      'beforeApplicationShutdown',
      'http closed',
      'onApplicationShutdown',
    ]);
  });
});
