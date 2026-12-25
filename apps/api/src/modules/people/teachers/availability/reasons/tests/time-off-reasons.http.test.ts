import type { Permission } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PERMISSION_RESOLVER, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import { featureRoot } from '@/common/infra/test-root';
import { SettingsService } from '@/common/settings/settings.service';
import { AvailabilityRepo, TeachersModule, TeachersRepo } from '@/modules/people/teachers';

const ID = '6f1c2b8e-0d0a-4c8e-9a51-2a6b0f6d9e11';
const TYPED = 'سفر';
const DAYS = {
  ...{ id: '8b3e4d0a-2f2c-4e0a-9c73-4c8d2b8f1a33', teacher_id: ID, created_by: null },
  ...{ starts_at: '2026-10-05T10:00:00Z', ends_at: '2026-10-06T10:00:00Z', reason: TYPED },
  ...{ created_at: '2026-10-01T10:00:00Z', updated_at: '2026-10-01T10:00:00Z' },
};

/** GET /teachers/:id/time-off by an admin whose role holds only these permissions. */
describe('the list of a teacher’s days off', () => {
  let app: NestFastifyApplication;
  const permissions = vi.fn<() => Promise<readonly Permission[]>>();
  const settings = { all: vi.fn() };
  const reasonFor = async (own: readonly Permission[], on: boolean) => {
    permissions.mockResolvedValue(own);
    settings.all.mockResolvedValue({ ...SETTING_DEFAULTS, hr_leave_lessons_enabled: on });
    const headers = { authorization: 'Bearer x' };
    const res = await app.inject({ method: 'GET', url: `/teachers/${ID}/time-off`, headers });
    return res.json()[0]?.reason;
  };

  beforeAll(async () => {
    const verify = async () => ({ id: 'a1', email: null, role: 'admin' });
    const mod = await Test.createTestingModule({ imports: [featureRoot(TeachersModule)] })
      .overrideProvider(PERMISSION_RESOLVER)
      .useValue(permissions)
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verify)
      .overrideProvider(SettingsService)
      .useValue(settings)
      .overrideProvider(TeachersRepo)
      .useValue({ idByProfile: async () => null })
      .overrideProvider(AvailabilityRepo)
      .useValue({ listTimeOff: async () => [DAYS] })
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());

  it('the reason goes to who may write days off, not to who may only look', async () => {
    const look = 'availability.read';
    await expect(reasonFor([look, 'availability.write'], true)).resolves.toBe(TYPED);
    await expect(reasonFor([look], true)).resolves.toBeNull();
    await expect(reasonFor([look], false)).resolves.toBe(TYPED);
  });
});
