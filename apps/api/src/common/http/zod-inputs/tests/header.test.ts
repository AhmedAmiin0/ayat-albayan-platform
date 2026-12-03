import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { OneHeaderProbeModule } from './fixtures/header-probe.module';

let app: NestFastifyApplication;
beforeAll(async () => {
  const mod = await Test.createTestingModule({ imports: [OneHeaderProbeModule] }).compile();
  app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
});
afterAll(() => app.close());

const get = (url: string, headers: Record<string, string> = {}) =>
  app.inject({ method: 'GET', url, headers });

describe('ZodHeader', () => {
  it('hands the handler the one header, named in any case', async () => {
    const res = await get('/probe/lenient', { 'x-tag': 'web/1', 'x-other': 'dropped' });
    expect(res.json()).toEqual({ tag: 'web/1' });
  });

  it('a missing header reads as absent under a lenient schema', async () => {
    expect((await get('/probe/lenient')).json()).toEqual({ tag: null });
  });

  it('a header its schema rejects is the one 400 envelope', async () => {
    const res = await get('/probe/strict', { 'x-tag': 'a' });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ message: 'validation_failed' });
  });
});
