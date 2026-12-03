import { Controller, Get, Module } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ZodHeader } from '@/common/http/zod-inputs';

const lenient = z.string().optional().catch(undefined);
const strict = z.string().min(2);

@Controller('probe')
class OneHeaderProbeController {
  @Get('lenient')
  lenient(@ZodHeader('X-Tag', lenient) tag: string | undefined) {
    return { tag: tag ?? null };
  }

  @Get('strict')
  strict(@ZodHeader('x-tag', strict) tag: string) {
    return { tag };
  }
}

@Module({ controllers: [OneHeaderProbeController] })
class OneHeaderProbeModule {}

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
