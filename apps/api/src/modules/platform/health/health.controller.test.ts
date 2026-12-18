import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { jobGate } from '@/config/role/background-job';
import { StorageHealth } from '@/common/storage/probe';
import { HealthController } from './health.controller';

const storage = { driver: 'supabase', status: 'ok' } as const;
let app: NestFastifyApplication | undefined;

async function health(role: string): Promise<{ statusCode: number; body: unknown }> {
  await app?.close();
  vi.stubEnv('APP_ROLE', role);
  const mod = await Test.createTestingModule({
    controllers: [HealthController],
    providers: [{ provide: StorageHealth, useValue: { view: () => Promise.resolve(storage) } }],
  }).compile();
  app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const res = await app.inject({ method: 'GET', url: '/health' });
  return { statusCode: res.statusCode, body: res.json() };
}

// roll.sh asks a new worker's /health for `lease: 'held'` (docs/09 «Worker handover»); the status
// stays 200 either way, so Docker's health check and the load balancer read it as before.
describe('GET /health: the worker lease', () => {
  afterEach(async () => {
    jobGate.reset();
    vi.unstubAllEnvs();
    await app?.close();
    app = undefined;
  });

  it('a worker holding the lease says held', async () => {
    await jobGate.open();
    expect(await health('worker')).toEqual({
      statusCode: 200,
      body: { status: 'ok', storage, lease: 'held' },
    });
  });

  it('a worker without it (waiting, or lost) says waiting, still 200', async () => {
    expect(await health('worker')).toEqual({
      statusCode: 200,
      body: { status: 'ok', storage, lease: 'waiting' },
    });
    await jobGate.open();
    await jobGate.close();
    expect((await health('worker')).body).toEqual({ status: 'ok', storage, lease: 'waiting' });
  });

  it.each(['api', 'all'])('%s takes no lease: no lease field', async (role) => {
    await jobGate.open();
    expect(await health(role)).toEqual({ statusCode: 200, body: { status: 'ok', storage } });
  });
});
