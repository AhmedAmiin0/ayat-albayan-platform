import { monthParam } from '@ab/money';
import {
  HR_PART_MASTERED,
  HR_PART_NEEDS,
  HR_PARTS,
  HR_SWITCH_KEY,
  hrPartOn,
  type AcademySettings,
  type HrSwitches,
  type HrValueKey,
} from '@ab/settings';
import type { HrSettingsView, HrValues, HrValuesPatch } from './hr-config.schemas';

/** The stored month of a summary: an empty (or unreadable) one means today's sums. */
const readMonth = (stored: string): string | null =>
  monthParam.nullable().catch(null).parse(stored);

const storedMonth = (month: string | null | undefined): string | undefined =>
  month === null ? '' : month;

const hrValuesView = (stored: Pick<AcademySettings, HrValueKey>): HrValues => ({
  leave_approval: stored.hr_leave_approval,
  pay_two_people: stored.hr_pay_two_people,
  pay_alert_percent: stored.hr_pay_alert_percent,
  pay_run_day: stored.hr_pay_run_day,
  pay_staff_sees: stored.hr_pay_staff_sees,
  sales_pay_from: readMonth(stored.hr_sales_pay_from),
  staff_pay_from: readMonth(stored.hr_staff_pay_from),
  papers_backup: stored.hr_papers_backup,
});

/** Every part in page order, on as stored and live as hrPartOn says, with the single values. */
export const hrSettingsView = (
  stored: HrSwitches & Pick<AcademySettings, HrValueKey>,
): HrSettingsView => ({
  on: stored.hr_enabled,
  parts: HR_PARTS.map((part) => ({
    part,
    on: stored[HR_SWITCH_KEY[part]],
    live: hrPartOn(stored, part),
    needs: HR_PART_NEEDS[part],
    mastered: HR_PART_MASTERED[part],
  })),
  ...hrValuesView(stored),
});

/**
 * The rows a patch writes. A null month is stored empty; a value left out stays undefined, which
 * the settings write skips, so two admins saving different values never undo each other.
 */
export const hrValueRows = (patch: HrValuesPatch): Partial<Pick<AcademySettings, HrValueKey>> => ({
  hr_leave_approval: patch.leave_approval,
  hr_pay_two_people: patch.pay_two_people,
  hr_pay_alert_percent: patch.pay_alert_percent,
  hr_pay_run_day: patch.pay_run_day,
  hr_pay_staff_sees: patch.pay_staff_sees,
  hr_sales_pay_from: storedMonth(patch.sales_pay_from),
  hr_staff_pay_from: storedMonth(patch.staff_pay_from),
  hr_papers_backup: patch.papers_backup,
});
