import { assetStatementsOf } from '@ab/shared';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { IS_PUBLIC } from '@/common/auth/decorators';
import { AppLinksController } from '@/modules/platform/app-links/app-links.controller';

describe('GET /.well-known/assetlinks.json (public)', () => {
  let app: NestFastifyApplication;
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ controllers: [AppLinksController] }).compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());

  it("answers the api host's statements: the staff app only", async () => {
    const res = await app.inject({ method: 'GET', url: '/.well-known/assetlinks.json' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual(assetStatementsOf('api.ayatalbayan.com'));
    expect(res.json()).toMatchObject([{ target: { package_name: 'com.ayatalbayan.admin' } }]);
  });

  it('is plain JSON, cached five minutes, never a redirect', async () => {
    const res = await app.inject({ method: 'GET', url: '/.well-known/assetlinks.json' });
    expect(res.headers['content-type']).toMatch(/^application\/json(;|$)/);
    expect(res.headers['cache-control']).toBe('public, max-age=300');
    expect(res.headers.location).toBeUndefined();
  });

  it('serves nothing else under /.well-known', async () => {
    const res = await app.inject({ method: 'GET', url: '/.well-known/assetlinks' });
    expect(res.statusCode).toBe(404);
  });

  it('opens from its route object, with no sign-in', () => {
    const serve: object = Object(Reflect.get(AppLinksController.prototype, 'serve'));
    expect(Reflect.getOwnMetadata(IS_PUBLIC, serve)).toBe(true);
  });
});
