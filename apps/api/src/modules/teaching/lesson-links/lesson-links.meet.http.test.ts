import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { TeacherJoin } from './join.service';
import { TeacherMeetController } from './lesson-links.controller';
import { LessonLinksLimit } from './lesson-links.limit';

const INVALID = 'هذا الرابط غير صالح أو انتهت صلاحيته.';
const MEET = 'https://meet.google.com/abc-defg-hij';

describe('GET /meet/:token (public)', () => {
  let app: NestFastifyApplication;
  const limit = { check: vi.fn(async () => undefined) };
  const join = { meet: vi.fn(async (t: string) => (t === 'good' ? MEET : null)) };
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ controllers: [TeacherMeetController] })
      .useMocker((token) =>
        new Map<unknown, unknown>([
          [TeacherJoin, join],
          [LessonLinksLimit, limit],
        ]).get(token),
      )
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());

  it('302 to the lesson’s stored link, never cached; rate-limited as its own route', async () => {
    const res = await app.inject({ method: 'GET', url: '/meet/good' });
    expect([res.statusCode, res.headers.location]).toEqual([302, MEET]);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(limit.check).toHaveBeenCalledWith('meet', { ip: expect.any(String), link: 'good' });
  });

  it('an invalid or expired token, or no stored link: the «invalid link» page, no Location', async () => {
    const res = await app.inject({ method: 'GET', url: '/meet/bad' });
    expect([res.statusCode, res.headers.location, res.body]).toEqual([404, undefined, INVALID]);
  });
});
