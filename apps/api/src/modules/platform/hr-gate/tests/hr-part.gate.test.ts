import { HR_PARTS } from '@ab/settings';
import { HR_PART_OFF } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { HrSettings } from '@/modules/platform/hr-gate/hr.settings';

const gate = (over: object = {}) => new HrPartGate(readerOf(HrSettings, over));

const OFF = { status: 404, response: { code: HR_PART_OFF } };

describe('HrPartGate (docs/81-hr.md §1): off = the routes do not exist', () => {
  it.each(HR_PARTS)('%s is off by default', async (part) => {
    expect(await gate().on(part)).toBe(false);
    await expect(gate().assertOn(part)).rejects.toMatchObject(OFF);
  });

  it('opens a base part by its own switch, with the module off, and no other part', async () => {
    const g = gate({ hr_adjustments_enabled: true, hr_staff_file_enabled: true });
    await expect(g.assertOn('adjustments')).resolves.toBeUndefined();
    await expect(g.assertOn('leave_lessons')).rejects.toMatchObject(OFF);
    await expect(g.assertOn('staff_file')).rejects.toMatchObject(OFF);
  });

  it('says whether any part is live: the module or a needy part alone is none', async () => {
    expect(await gate().anyOn()).toBe(false);
    expect(await gate({ hr_enabled: true, hr_pay_run_enabled: true }).anyOn()).toBe(false);
    expect(await gate({ hr_leave_lessons_enabled: true }).anyOn()).toBe(true);
    expect(await gate({ hr_enabled: true, hr_staff_file_enabled: true }).anyOn()).toBe(true);
  });

  it('keeps a part shut while the part it needs is off', async () => {
    const on = { hr_enabled: true, hr_pay_run_enabled: true };
    expect(await gate(on).on('pay_run')).toBe(false);
    expect(await gate({ ...on, hr_staff_file_enabled: true }).on('pay_run')).toBe(true);
  });
});
