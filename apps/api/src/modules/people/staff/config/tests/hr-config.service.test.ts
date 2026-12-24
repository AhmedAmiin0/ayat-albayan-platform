import type { AcademySettings } from '@ab/settings';
import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { SINGLETON_ENTITY_ID } from '@/common/audit/singleton-entity';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { HrConfigService } from '@/modules/people/staff/config/hr-config.service';
import { HrConfigSettings } from '@/modules/people/staff/config/hr-config.settings';

const ACTOR = 'a0000000-0000-4000-8000-000000000001';

function setup(saved: Partial<AcademySettings> = {}) {
  const settings = fakeSettings(saved);
  const audit = { record: vi.fn(async () => undefined) };
  const svc = new HrConfigService(
    new HrConfigSettings(settings),
    audit as unknown as AuditService,
  );
  return { svc, settings, audit };
}

const logged = (action: string, before: object, after: object) => ({
  actorId: ACTOR,
  entity: 'settings',
  entityId: SINGLETON_ENTITY_ID,
  action,
  before,
  after,
});

describe('HrConfigService.setPart (docs/81-hr.md §1)', () => {
  it('writes only the switch of the part, audited', async () => {
    const { svc, settings, audit } = setup();
    await svc.setPart({ part: 'staff_file', on: true }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith({ hr_staff_file_enabled: true }, ACTOR);
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(
      logged('hr_part', { part: 'staff_file', on: false }, { part: 'staff_file', on: true }),
    );
  });

  it('turns the whole module off, whatever its parts are', async () => {
    const { svc, settings, audit } = setup({ hr_enabled: true, hr_pay_run_enabled: true });
    await svc.setPart({ part: 'module', on: false }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith({ hr_enabled: false }, ACTOR);
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(
      logged('hr_part', { part: 'module', on: true }, { part: 'module', on: false }),
    );
  });

  it.each(['leave_requests', 'pay_run'] as const)(
    'refuses %s before the staff file: 409, nothing written or audited',
    async (part) => {
      const { svc, settings, audit } = setup({ hr_enabled: true });
      await expect(svc.setPart({ part, on: true }, ACTOR)).rejects.toMatchObject({
        status: 409,
        response: { code: 'hr_part_needs' },
      });
      expect(settings.write).not.toHaveBeenCalled();
      expect(audit.record).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['leave_lessons', 'hr_leave_lessons_enabled'],
    ['adjustments', 'hr_adjustments_enabled'],
  ] as const)('turns the base part %s on while the module is off', async (part, key) => {
    const { svc, settings } = setup();
    await svc.setPart({ part, on: true }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith({ [key]: true }, ACTOR);
  });

  it('sets a part ready while the module itself is still off', async () => {
    const { svc, settings } = setup({ hr_staff_file_enabled: true });
    await svc.setPart({ part: 'pay_run', on: true }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith({ hr_pay_run_enabled: true }, ACTOR);
  });

  it('turns the staff file off and leaves the parts built on it as they are', async () => {
    const { svc, settings } = setup({ hr_staff_file_enabled: true, hr_pay_run_enabled: true });
    await svc.setPart({ part: 'staff_file', on: false }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith({ hr_staff_file_enabled: false }, ACTOR);
  });

  it('always lets a part be turned off, also one that waits for another', async () => {
    const { svc, settings } = setup({ hr_pay_run_enabled: true });
    await svc.setPart({ part: 'pay_run', on: false }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith({ hr_pay_run_enabled: false }, ACTOR);
  });
});

describe('HrConfigService.saveValues (docs/81-hr.md §2)', () => {
  it('audits only the values that were sent, with what they were', async () => {
    const { svc, settings, audit } = setup({ hr_sales_pay_from: '2027-02' });
    await svc.saveValues({ pay_run_day: 25, sales_pay_from: null }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith(
      { hr_pay_run_day: 25, hr_sales_pay_from: '' },
      ACTOR,
    );
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(
      logged(
        'hr_values',
        { pay_run_day: 28, sales_pay_from: '2027-02' },
        { pay_run_day: 25, sales_pay_from: null },
      ),
    );
  });
});
