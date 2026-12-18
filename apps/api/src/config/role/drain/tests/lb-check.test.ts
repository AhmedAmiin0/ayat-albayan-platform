import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { answersDraining, LB_CHECK_HEADER, registerLbCheck } from '@/config/role/drain/lb-check';
import type { DrainState } from '@/config/role/drain/drain.types';

const LIVE = { status: 'ok' };
let app: NestFastifyApplication | undefined;

async function boot(state: DrainState): Promise<NestFastifyApplication> {
  const mod = await Test.createTestingModule({}).compile();
  app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  registerLbCheck(app, state);
  const fastify = app.getHttpAdapter().getInstance();
  fastify.get('/health', async () => LIVE);
  await app.init();
  await fastify.ready();
  return app;
}

const lbCheck = { [LB_CHECK_HEADER]: '1' };

describe('GET /health while the process drains', () => {
  afterEach(() => app?.close());

  it('answers 503 to the load balancer check only', async () => {
    const res = await (await boot({ draining: true })).inject({
      method: 'GET',
      url: '/health',
      headers: lbCheck,
    });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ code: 'draining', message: 'draining' });
  });

  it('keeps 200 and the body for every other caller', async () => {
    const res = await (await boot({ draining: true })).inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual(LIVE);
  });

  it('keeps 200 for the check while the process is not draining', async () => {
    const live = await boot({ draining: false });
    for (const headers of [lbCheck, {}]) {
      const res = await live.inject({ method: 'GET', url: '/health', headers });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual(LIVE);
    }
  });

  it('sees a state flipped after boot', async () => {
    const state = { draining: false };
    const live = await boot(state);
    state.draining = true;
    const res = await live.inject({ method: 'GET', url: '/health?x=1', headers: lbCheck });
    expect(res.statusCode).toBe(503);
  });
});

describe('answersDraining', () => {
  const at = (url: string, check: string | string[] | undefined, draining = true) =>
    answersDraining({ draining, url, check });

  it('needs the drain, the header with its value and the /health path', () => {
    expect(at('/health', '1')).toBe(true);
    expect(at('/health', '1', false)).toBe(false);
    expect(at('/health', undefined)).toBe(false);
    expect(at('/health', '0')).toBe(false);
    expect(at('/health', ['1', '1'])).toBe(false);
    expect(at('/ready', '1')).toBe(false);
    expect(at('/healthz', '1')).toBe(false);
  });
});
