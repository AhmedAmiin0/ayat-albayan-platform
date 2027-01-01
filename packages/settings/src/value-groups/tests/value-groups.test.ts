import { describe, expect, it } from 'vitest';
import { SETTING_KEYS } from '../../registry';
import {
  EDITABLE_VALUE_KEYS,
  isEditableValueKey,
  OWN_EDITOR_KEYS,
  OWN_PAGE_KEYS,
  OWNED_VALUE_GROUPS,
  VALUE_CONFIRM,
  VALUE_GROUP_IDS,
  VALUE_GROUPS,
  valueGroupKeys,
} from '../value-groups';

describe('«القيم» groups', () => {
  const owned: readonly string[] = Object.values(OWNED_VALUE_GROUPS).flat();

  it('place every settings key exactly once: 77 editable, 1 with its own editor, 26 owned, 14 on their own page', () => {
    expect(EDITABLE_VALUE_KEYS).toHaveLength(77);
    expect(OWN_EDITOR_KEYS).toEqual(['gender_rule']);
    expect(OWN_PAGE_KEYS).toHaveLength(14);
    expect(owned).toHaveLength(26);
    const shown = VALUE_GROUP_IDS.flatMap(valueGroupKeys);
    const placed = [...shown, ...owned, ...OWN_PAGE_KEYS];
    expect(placed.sort()).toEqual([...SETTING_KEYS].sort());
  });

  it('open «الجدول والحلقات» with who teaches the girls, which the common save never writes', () => {
    expect(valueGroupKeys('schedule')).toEqual(['gender_rule', ...VALUE_GROUPS.schedule]);
    expect(valueGroupKeys('payouts')).toEqual(VALUE_GROUPS.payouts);
    expect(isEditableValueKey('gender_rule')).toBe(false);
  });

  it('never let «القيم» edit a module-owned key', () => {
    for (const key of [...owned, ...OWN_PAGE_KEYS]) expect(isEditableValueKey(key)).toBe(false);
    expect(isEditableValueKey('not_a_key')).toBe(false);
    expect(isEditableValueKey('booking_horizon_weeks')).toBe(true);
  });

  it('keep no group longer than 8 rows (one screen per view)', () => {
    const shown = VALUE_GROUP_IDS.map(valueGroupKeys);
    for (const keys of [...shown, ...Object.values(OWNED_VALUE_GROUPS)]) {
      expect(keys.length).toBeLessThanOrEqual(8);
    }
  });

  it('ask before every confirmed key, typed for the two retention values', () => {
    expect(VALUE_CONFIRM.recording_retention_days).toBe('typed');
    expect(VALUE_CONFIRM.activity_retention_days).toBe('typed');
    for (const key of Object.keys(VALUE_CONFIRM)) expect(isEditableValueKey(key)).toBe(true);
  });
});
