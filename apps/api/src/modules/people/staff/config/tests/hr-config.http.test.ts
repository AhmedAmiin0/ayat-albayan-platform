import { SETTING_DEFAULTS } from '@ab/settings';
import { hrSettingsView } from '@ab/shared';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PERMISSION_RESOLVER,
  systemResolver,
  TOKEN_VERIFIER,
  type TokenVerifier,
} from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { messagingRoot } from '@/common/infra/test-root';
import { HrConfigModule } from '@/modules/people/staff/config';
import { HrConfigService } from '@/modules/people/staff/config/hr-config.service';

// The /hr/settings routes through the real guards and schemas; the service is spied on.
const VIEW = hrSettingsView(SETTING_DEFAULTS);
const ADMIN = 'a0000000-0000-4000-8000-000000000001';

const verify: TokenVerifier = (role) =>
  Promise.resolve({ id: ADMIN, email: null, role: role as AuthUser['role'] });

describe('/hr/settings', () => {
  let app: NestFastifyApplication;
  let config: HrConfigService;
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [messagingRoot(HrConfigModule)] })
      .overrideProvider(PERMISSION_RESOLVER)
      .useValue(systemResolver)
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verify)
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    config = app.get(HrConfigService);
  });
  afterAll(() => app.close());
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(config, 'view').mockResolvedValue(VIEW);
    vi.spyOn(config, 'setPart').mockResolvedValue(VIEW);
    vi.spyOn(config, 'saveValues').mockResolvedValue(VIEW);
  });

  const as = (role: string) => (method: 'GET' | 'PUT' | 'PATCH', url: string, body?: object) =>
    app.inject({
      method,
      url,
      headers: { authorization: `Bearer ${role}` },
      ...(body ? { payload: body } : {}),
    });
  const call = as('admin');

  it('the admin reads the view, flips a part and saves a value', async () => {
    expect((await call('GET', '/hr/settings')).json()).toEqual(VIEW);
    const flipped = await call('PUT', '/hr/settings/parts/module', { on: true });
    expect([flipped.statusCode, flipped.json()]).toEqual([200, VIEW]);
    expect(config.setPart).toHaveBeenCalledWith({ part: 'module', on: true }, ADMIN);
    expect((await call('PATCH', '/hr/settings', { pay_run_day: 25 })).statusCode).toBe(200);
    expect(config.saveValues).toHaveBeenCalledWith({ pay_run_day: 25 }, ADMIN);
  });

  it.each([
    ['PUT', '/hr/settings/parts/payroll', { on: true }],
    ['PUT', '/hr/settings/parts/pay_run', { on: 'yes' }],
    ['PATCH', '/hr/settings', {}],
    ['PATCH', '/hr/settings', { pay_run_day: 31 }],
    ['PATCH', '/hr/settings', { hr_enabled: true }],
  ] as const)('%s %s with %o is 400 and saves nothing', async (method, url, body) => {
    expect((await call(method, url, body)).statusCode).toBe(400);
    expect(config.setPart).not.toHaveBeenCalled();
    expect(config.saveValues).not.toHaveBeenCalled();
  });

  it.each(['teacher', 'sales', 'assistant'])('%s is 403 on all three', async (role) => {
    const answers = [
      await as(role)('GET', '/hr/settings'),
      await as(role)('PUT', '/hr/settings/parts/module', { on: true }),
      await as(role)('PATCH', '/hr/settings', { pay_run_day: 25 }),
    ];
    expect(answers.map((r) => r.statusCode)).toEqual([403, 403, 403]);
  });
});
