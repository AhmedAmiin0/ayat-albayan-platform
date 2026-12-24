import { describe, expect, it } from 'vitest';
import { OWNED_SETTING_KEYS } from '../../../ownership';
import { PUBLIC_SETTING_KEYS } from '../../../public';
import { SETTING_DEFAULTS, settingDef, SETTINGS_REGISTRY } from '../../../registry';
import { isValidSetting } from '../../../validation/validate';
import { HR_PARTS, HR_SETTINGS, HR_SWITCH_KEY, HR_SWITCH_KEYS, HR_VALUE_KEYS } from '../index';

const published: readonly string[] = PUBLIC_SETTING_KEYS;

describe('the hr settings (docs/81-hr.md §1, §2)', () => {
  it('are the six switches and the eight single values', () => {
    expect(Object.keys(HR_SETTINGS)).toEqual([...HR_SWITCH_KEYS, ...HR_VALUE_KEYS]);
    expect([HR_SWITCH_KEYS.length, HR_VALUE_KEYS.length]).toEqual([6, 8]);
  });

  it('map the module and each part to its own switch, in page order', () => {
    const parts = HR_PARTS.map((part) => HR_SWITCH_KEY[part]);
    expect([HR_SWITCH_KEY.module, ...parts]).toEqual([...HR_SWITCH_KEYS]);
  });

  it.each(HR_SWITCH_KEYS)('%s is a public bool, off by default', (key) => {
    expect(SETTINGS_REGISTRY[key]).toMatchObject({ type: 'bool', default: false, public: true });
  });

  it.each([...HR_SWITCH_KEYS, ...HR_VALUE_KEYS])('%s is written by the hr routes only', (key) => {
    expect(settingDef(key)).toMatchObject({ ownedBy: 'hr_settings', form: false, patch: false });
    expect(OWNED_SETTING_KEYS[key]).toBe('hr_settings');
  });

  it('starts with the defaults of the table, and publishes none of the values', () => {
    expect(HR_VALUE_KEYS.map((key) => SETTING_DEFAULTS[key])).toEqual([
      'direct',
      true,
      20,
      28,
      true,
      '',
      '',
      false,
    ]);
    expect(HR_VALUE_KEYS.filter((key) => published.includes(key))).toEqual([]);
  });

  it.each([
    ['hr_pay_alert_percent', 0, 100],
    ['hr_pay_run_day', 1, 28],
  ] as const)('%s takes %i to %i, nothing outside', (key, low, high) => {
    const def = settingDef(key);
    expect([low, high, low - 1, high + 1].map((n) => isValidSetting(def, n))).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});
