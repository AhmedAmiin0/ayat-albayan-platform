import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { declaredSchema } from '@/common/http/zod-inputs/zod-schemas';
import { ZodPipe } from '@/common/http/zod-inputs/zod.pipe';
import { month, monthOrInvalid } from './fixtures/query-probe';
import { QueryProbeModule } from './fixtures/query-probe.module';

describe('ZodQuery with the route parse', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const ref = await Test.createTestingModule({ imports: [QueryProbeModule] }).compile();
    app = ref.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(() => app.close());

  const get = (url: string) => app.inject({ method: 'GET', url });

  it('a bad query without a parse is the validation_failed envelope', async () => {
    const res = await get('/probe/plain?month=2026-13');
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ message: 'validation_failed' });
  });

  it('a bad query with a parse answers the route its own code', async () => {
    const res = await get('/probe/own?month=2026-13');
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ message: 'invalid_month' });
  });

  it('a good query with a parse reaches the handler as the parse returns it', async () => {
    const res = await get('/probe/own?month=2026-11');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ month: '2026-11' });
  });

  it('the pipe still declares the schema for the contract map', () => {
    const pipe = new ZodPipe(month, monthOrInvalid);
    expect(declaredSchema(pipe)).toBe(month);
  });
});
