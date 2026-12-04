import { Controller, Get } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { corsOptions } from './cors';

@Controller('ping')
class PingController {
  @Get()
  ping(): { ok: true } {
    return { ok: true };
  }
}

describe('cors for the web apps', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ controllers: [PingController] }).compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), {
      logger: false,
    });
    app.enableCors(corsOptions(' https://staff.example , https://family.example'));
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());

  const get = (origin: string) => app.inject({ method: 'GET', url: '/ping', headers: { origin } });

  it('lets a listed origin read the Date header, its clock for «now» (docs/57 R16)', async () => {
    const res = await get('https://family.example');
    expect(res.headers['access-control-allow-origin']).toBe('https://family.example');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['access-control-expose-headers']).toBe('Date');
  });

  it('answers another origin without the cors headers', async () => {
    const res = await get('https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
