import type { SettingDef } from '../../defs';
import { HR_LEAVE_APPROVALS } from './hr-values';

const owned = {
  module: 'hr',
  group: 'academy',
  ownedBy: 'hr_settings',
  form: false,
  patch: false,
} as const;

/** Public, so the apps hide the rows and tabs of a part that is off. */
const partSwitch = (name: string) =>
  ({
    ...owned,
    public: true,
    type: 'bool',
    default: false,
    labelKey: `hr.parts.${name}.name`,
    hintKey: `hr.parts.${name}.desc`,
  }) as const;

const value = (name: string) =>
  ({
    ...owned,
    labelKey: `hr.settings.${name}.name`,
    hintKey: `hr.settings.${name}.desc`,
  }) as const;

/** `YYYY-MM`, or empty for today's sums: the PATCH contract parses it as a month. */
const fromMonth = { type: 'string', default: '', minLength: 0, maxLength: 7 } as const;

/**
 * docs/81-hr.md §1, §2. The switches are written only by PUT /hr/settings/parts/:part and the
 * values only by PATCH /hr/settings; PATCH /settings writes neither. Off hides a part and never
 * deletes its data.
 */
export const HR_SETTINGS = {
  hr_enabled: partSwitch('module'),
  hr_leave_lessons_enabled: partSwitch('leave_lessons'),
  hr_staff_file_enabled: partSwitch('staff_file'),
  hr_leave_requests_enabled: partSwitch('leave_requests'),
  hr_adjustments_enabled: partSwitch('adjustments'),
  hr_pay_run_enabled: partSwitch('pay_run'),
  hr_leave_approval: {
    ...value('leave_approval'),
    type: 'enum',
    default: 'direct',
    options: HR_LEAVE_APPROVALS,
  },
  hr_pay_two_people: { ...value('pay_two_people'), type: 'bool', default: true },
  hr_pay_alert_percent: {
    ...value('pay_alert_percent'),
    type: 'int',
    default: 20,
    min: 0,
    max: 100,
  },
  hr_pay_run_day: { ...value('pay_run_day'), type: 'int', default: 28, min: 1, max: 28 },
  hr_pay_staff_sees: { ...value('pay_staff_sees'), type: 'bool', default: true },
  hr_sales_pay_from: { ...value('sales_pay_from'), ...fromMonth },
  hr_staff_pay_from: { ...value('staff_pay_from'), ...fromMonth },
  hr_papers_backup: { ...value('papers_backup'), type: 'bool', default: false },
} as const satisfies Record<string, SettingDef>;
