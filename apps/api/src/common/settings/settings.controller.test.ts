import { SETTING_DEFAULTS } from '@ab/settings';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { featureRoot } from '@/common/infra/test-root';
import { SettingsModule } from './settings.module';
import { AuditService } from '@/common/audit/audit.service';
import { SINGLETON_ENTITY_ID } from '@/common/audit/singleton-entity';
import {
  PERMISSION_RESOLVER,
  systemResolver,
  TOKEN_VERIFIER,
  type TokenVerifier,
} from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { SettingsService } from './settings.service';

const USERS: Record<string, AuthUser> = {
  admin: { id: 'a0000000-0000-4000-8000-000000000001', email: null, role: 'admin' },
  teacher: { id: 'p0000000-0000-4000-8000-000000000002', email: null, role: 'teacher' },
};
const verify: TokenVerifier = async (token) => {
  const user = USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};
const settings = { all: vi.fn(), write: vi.fn() };
const audit = { record: vi.fn() };

describe('GET/PATCH /settings — late-cancel hours and horizon (R-SCH-07, R-SCH-02)', () => {
  let app: NestFastifyApplication;
  const call = (method: 'GET' | 'PATCH', token = 'admin', payload?: object) =>
    app.inject({
      method,
      url: '/settings',
      payload,
      headers: { authorization: `Bearer ${token}` },
    });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [featureRoot(SettingsModule)] })
      .overrideProvider(PERMISSION_RESOLVER)
      .useValue(systemResolver)
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verify)
      .overrideProvider(SettingsService)
      .useValue(settings)
      .overrideProvider(AuditService)
      .useValue(audit)
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    settings.all.mockResolvedValue(SETTING_DEFAULTS);
  });

  it('admins read them; late-cancel is OFF (null) by default; teachers get 403', async () => {
    expect((await call('GET')).json()).toEqual(SETTING_DEFAULTS);
    expect(SETTING_DEFAULTS.late_cancel_hours).toBeNull();
    expect((await call('GET', 'teacher')).statusCode).toBe(403);
  });

  it('a stored value the shared schema refuses is a 500 response_invalid, never the value', async () => {
    settings.all.mockResolvedValue({ ...SETTING_DEFAULTS, reminder_minutes_before: 721 });
    const res = await call('GET');
    expect(res.statusCode).toBe(500);
    expect(res.json().code).toBe('response_invalid');
  });

  it('PATCH writes only the given keys and audits before/after', async () => {
    const after = { ...SETTING_DEFAULTS, late_cancel_hours: 24 };
    settings.all.mockResolvedValueOnce(SETTING_DEFAULTS).mockResolvedValue(after);
    const res = await call('PATCH', 'admin', { lateCancelHours: 24 });
    expect(res.json()).toMatchObject(after);
    expect(settings.write).toHaveBeenCalledWith({ late_cancel_hours: 24 }, USERS.admin?.id);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ entity: 'settings', before: SETTING_DEFAULTS, after }),
    );
  });

  it('PATCH answers the full settings plus saved / moved / invalid', async () => {
    const after = { ...SETTING_DEFAULTS, late_cancel_hours: 24 };
    settings.all.mockResolvedValueOnce(SETTING_DEFAULTS).mockResolvedValue(after);
    const res = await call('PATCH', 'admin', {
      lateCancelHours: 24,
      autoMessagesEnabled: true,
      bookingHorizonWeeks: 13,
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      ...after,
      saved: ['late_cancel_hours'],
      moved: ['auto_messages_enabled'],
      invalid: ['booking_horizon_weeks'],
    });
    expect(settings.write).toHaveBeenCalledExactlyOnceWith(
      { late_cancel_hours: 24 },
      USERS.admin?.id,
    );
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        entity: 'settings',
        entityId: SINGLETON_ENTITY_ID,
        action: 'update',
        before: SETTING_DEFAULTS,
        after,
      }),
    );
    expect((await call('PATCH', 'teacher', { lateCancelHours: 24 })).statusCode).toBe(403);
  });

  it('null turns the policy back OFF; out-of-range values → 400', async () => {
    await call('PATCH', 'admin', { lateCancelHours: null });
    expect(settings.write).toHaveBeenCalledWith({ late_cancel_hours: null }, expect.any(String));
    expect((await call('PATCH', 'admin', { bookingHorizonWeeks: 13 })).statusCode).toBe(400);
    expect((await call('PATCH', 'admin', { lateCancelHours: 0 })).statusCode).toBe(400);
  });

  it('Phase 3 keys (R-SUB-02, R-REP-02, R-RPT-02, R-PAY-02) map to their snake_case rows', async () => {
    const body = { renewalAlertRemaining: 3, payoutCountLate: true, reportingCurrency: 'EGP' };
    expect((await call('PATCH', 'admin', body)).statusCode).toBe(200);
    expect(settings.write).toHaveBeenCalledWith(
      { renewal_alert_remaining: 3, payout_count_late: true, reporting_currency: 'EGP' },
      USERS.admin?.id,
    );
    expect((await call('PATCH', 'admin', { reportingCurrency: 'sar' })).statusCode).toBe(400);
    expect((await call('PATCH', 'admin', { reportTeacherEditHours: 169 })).statusCode).toBe(400);
  });

  it('PATCH validates the new keys from the registry (E.164, min/max)', async () => {
    expect((await call('PATCH', 'admin', { academyWhatsappE164: '0566101447' })).statusCode).toBe(
      400,
    );
    expect((await call('PATCH', 'admin', { joinOpensBeforeMin: 181 })).statusCode).toBe(400);
    expect((await call('PATCH', 'admin', { joinOpensBeforeMin: 30 })).statusCode).toBe(200);
    expect(settings.write).toHaveBeenCalledWith({ join_opens_before_min: 30 }, USERS.admin?.id);
  });
});
