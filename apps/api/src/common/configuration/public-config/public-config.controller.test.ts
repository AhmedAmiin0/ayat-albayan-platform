import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { featureRoot } from '@/common/infra/test-root';
import { PublicConfigModule } from './public-config.module';
import { PERMISSION_RESOLVER, systemResolver } from '@/common/auth/auth.guard';
import { CustomConfigService } from '@/common/configuration/custom-config/custom-config.service';
import { fakeConfigStore } from '@/common/configuration/config-store/config-store.fakes';
import type { Db } from '@/common/db/db.module';
import { SettingsService } from '@/common/settings/settings.service';
import { IS_PUBLIC, OWN_PUBLIC } from '@/common/auth/decorators';
import { PublicConfigController } from './public-config.controller';

const settings = { publicView: vi.fn() };
const custom = { publicRows: vi.fn() };
const OLD_STAFF_APP = {
  teacher_internal_meetings_enabled: true,
  teacher_scheduled_meetings_enabled: true,
};

/** A real SettingsService over `rows` (no cache), for the public subset it computes. */
function realSettings(rows: { key: string; value: unknown }[]): SettingsService {
  const select = vi.fn().mockResolvedValue({ data: rows, error: null });
  return new SettingsService({ from: () => ({ select }) } as unknown as Db, 0, fakeConfigStore());
}

describe('GET /settings/public (no login)', () => {
  let app: NestFastifyApplication;
  const get = () => app.inject({ method: 'GET', url: '/settings/public' });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [featureRoot(PublicConfigModule)] })
      .overrideProvider(PERMISSION_RESOLVER).useValue(systemResolver)
      .overrideProvider(SettingsService).useValue(settings)
      .overrideProvider(CustomConfigService).useValue(custom)
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    custom.publicRows.mockResolvedValue([]);
  });

  it('needs no login and returns only the public keys; browsers may keep it a minute', async () => {
    settings.publicView.mockResolvedValue({ join_opens_before_min: 10 });
    const res = await get();
    const body = { ...OLD_STAFF_APP, join_opens_before_min: 10, custom: {} };
    expect([res.statusCode, res.json()]).toEqual([200, body]);
    expect(res.headers['cache-control']).toBe('public, max-age=60');
  });

  it('keeps the retired teacher meeting switches on for staff apps before 0.9.0', async () => {
    settings.publicView.mockResolvedValue({ join_opens_before_min: 10 });
    expect((await get()).json()).toMatchObject(OLD_STAFF_APP);
  });

  it('lets a registry key of the same name win over the old switches', async () => {
    settings.publicView.mockResolvedValue({ teacher_internal_meetings_enabled: false });
    expect((await get()).json()).toMatchObject({ teacher_internal_meetings_enabled: false });
  });

  it('adds the custom entries flagged public, never a private or shadowing row', async () => {
    settings.publicView.mockResolvedValue({ join_opens_before_min: 10 });
    custom.publicRows.mockResolvedValue([
      { key: 'promo', value: { text: 'hi' }, is_public: true },
      { key: 'internal.note', value: 'x', is_public: false },
      { key: 'messaging_enabled', value: 'shadow', is_public: true },
    ]);
    const shown = { promo: { text: 'hi' } };
    const body = { ...OLD_STAFF_APP, join_opens_before_min: 10, custom: shown };
    expect((await get()).json()).toEqual(body);
  });

  it('serves the registry public subset, defaults filled, and no private setting', async () => {
    const real = realSettings([{ key: 'upload_max_mb', value: 4 }, { key: 'messaging_enabled', value: true }]);
    settings.publicView.mockImplementation(() => real.publicView());
    const body = (await get()).json();
    const expected = { ...OLD_STAFF_APP, ...PUBLIC_SETTING_DEFAULTS, upload_max_mb: 4, custom: {} };
    expect(body).toEqual(expected);
    expect(body).not.toHaveProperty('messaging_enabled');
  });

  it('a bearer token changes nothing: the route stays public', async () => {
    settings.publicView.mockResolvedValue({ join_opens_before_min: 10 });
    const res = await app.inject({ method: 'GET', url: '/settings/public', headers: { authorization: 'Bearer junk' } });
    expect(res.statusCode).toBe(200);
  });
});

describe('public settings access', () => {
  it('is open through its route object alone', () => {
    const get: object = Object(Reflect.get(PublicConfigController.prototype, 'get'));
    expect(Reflect.getOwnMetadata(IS_PUBLIC, get)).toBe(true);
    expect(Reflect.getOwnMetadata(OWN_PUBLIC, get)).toBeUndefined();
  });
});
