import { Logger } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import { featureRoot } from '@/common/infra/test-root';
import { RoomEventsModule } from '@/modules/teaching/classroom/live/room-events';

// The room pages report why a join or its sound failed: ids and codes only, never free text.
const ROUTE = '/public/classroom/events';
const EVENT = {
  event: 'connect_failed',
  room: 'lesson-96d2e9ca-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
  identity: 'guest-1a2b3c',
  role: 'guest',
  ua: 'whatsapp',
  reason: 'NotAllowedError',
};
const LINE = `room_event ${JSON.stringify(EVENT)}`;

describe('POST /public/classroom/events (no session)', () => {
  let app: NestFastifyApplication;
  const logged = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  const post = (body: object, ip = '10.0.0.1') =>
    app.inject({ method: 'POST', url: ROUTE, payload: body, remoteAddress: ip });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [featureRoot(RoomEventsModule)] })
      .overrideProvider(PERMISSION_RESOLVER)
      .useValue(systemResolver)
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(() => Promise.reject(new Error('no session on this route')))
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());
  beforeEach(() => logged.mockClear());

  it('logs one line of the ids and codes, and answers 204 with no body', async () => {
    const res = await post(EVENT);
    expect([res.statusCode, res.body]).toEqual([204, '']);
    expect(logged.mock.calls.filter(([message]) => message === LINE)).toHaveLength(1);
  });

  it('logs a camera that failed by its reason alone', async () => {
    const lost = { ...EVENT, event: 'camera_lost', reason: 'NotReadableError' };
    expect((await post(lost, '10.0.0.2')).statusCode).toBe(204);
    expect(logged).toHaveBeenCalledWith(`room_event ${JSON.stringify(lost)}`);
  });

  it.each([
    ['free text in the reason', { ...EVENT, reason: 'the mic is broken' }],
    ['an unknown event', { ...EVENT, event: 'mic_on' }],
    ['an extra field', { ...EVENT, name: 'سهيلة' }],
    ['a missing room', { ...EVENT, room: undefined }],
  ])('400 for %s, and nothing is logged', async (_label, body) => {
    expect((await post(body)).statusCode).toBe(400);
    expect(logged).not.toHaveBeenCalledWith(expect.stringMatching(/^room_event/));
  });

  it('hammering one room from one address: 429 too_many_requests', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i += 1) statuses.push((await post(EVENT, '10.0.0.9')).statusCode);
    expect(statuses.slice(0, 10).every((s) => s === 204)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });
});
