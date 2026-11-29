import { Controller, Get, Module } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ZodHeaders } from '@/common/http/zod-inputs';

const lenient = z.object({ 'x-tag': z.string().optional().catch(undefined) });
const strict = z.object({ 'x-tag': z.string().min(2) });

@Controller('probe')
class HeaderProbeController {
  @Get('lenient')
  lenient(@ZodHeaders(lenient) headers: z.output<typeof lenient>) {
    return { tag: headers['x-tag'] ?? null };
  }

  @Get('strict')
  strict(@ZodHeaders(strict) headers: z.output<typeof strict>) {
    return { tag: headers['x-tag'] };
  }
}

@Module({ controllers: [HeaderProbeController] })
class HeaderProbeModule {}

let app: NestFastifyApplication;
beforeAll(async () => {
  const mod = await Test.createTestingModule({ imports: [HeaderProbeModule] }).compile();
  app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
});
afterAll(() => app.close());

const get = (url: string, headers: Record<string, string> = {}) =>
  app.inject({ method: 'GET', url, headers });

describe('ZodHeaders', () => {
  it('hands the handler the headers its schema reads', async () => {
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
