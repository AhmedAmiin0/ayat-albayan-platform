import type { AcademySettings } from '@ab/settings';
import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { HrConfigService } from '@/modules/people/staff/config/hr-config.service';
import { HrConfigSettings } from '@/modules/people/staff/config/hr-config.settings';

// The parts that are built on another one do not all exist yet: here every part does.
vi.mock('@ab/settings', async (orig) => ({ ...(await orig<object>()), hrPartBuilt: () => true }));

const ACTOR = 'a0000000-0000-4000-8000-000000000001';

function setup(saved: Partial<AcademySettings>) {
  const settings = fakeSettings(saved);
  const audit = { record: vi.fn(async () => undefined) };
  const svc = new HrConfigService(new HrConfigSettings(settings), audit as unknown as AuditService);
  return { svc, settings, audit };
}

describe('a part that is built on another one (docs/81-hr.md §1)', () => {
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

  it('is set ready while the module itself is still off', async () => {
    const { svc, settings } = setup({ hr_staff_file_enabled: true });
    await svc.setPart({ part: 'pay_run', on: true }, ACTOR);
    expect(settings.write).toHaveBeenCalledExactlyOnceWith({ hr_pay_run_enabled: true }, ACTOR);
  });
});
