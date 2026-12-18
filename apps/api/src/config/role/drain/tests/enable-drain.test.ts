import { ShutdownSignal } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { enableDrain } from '@/config/role/drain';

const DRAINED: string[] = [ShutdownSignal.SIGTERM, ShutdownSignal.SIGINT];

async function create(): Promise<NestFastifyApplication> {
  const mod = await Test.createTestingModule({}).compile();
  return mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
}

describe('enableDrain: who handles which signal', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('takes SIGTERM and SIGINT from Nest and listens to both with one handler', async () => {
    const app = await create();
    const nest = vi.spyOn(app, 'enableShutdownHooks').mockReturnValue(app);
    const on = vi.spyOn(process, 'on').mockImplementation(() => process);
    enableDrain(app, 'api');
    const listened = [...on.mock.calls];
    on.mockRestore();

    const toNest = nest.mock.calls[0]?.[0] ?? [];
    expect(toNest.length).toBeGreaterThan(0);
    expect(toNest).toContain(ShutdownSignal.SIGHUP);
    for (const signal of DRAINED) expect(toNest).not.toContain(signal);

    const own = listened.filter(([event]) => DRAINED.includes(String(event)));
    expect(own.map(([event]) => event)).toEqual(DRAINED);
    expect(own[0]?.[1]).toBe(own[1]?.[1]);
    await app.init();
    await app.close();
  });
});
