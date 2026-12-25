import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import ar from '@ab/shared/i18n/ar.json';
import { describe, expect, it } from 'vitest';
import { offeredNames } from '../activity-names';

const { entities, actions } = ar.activity;
const OFF = PUBLIC_SETTING_DEFAULTS;
const LEAVE = { ...OFF, hr_leave_lessons_enabled: true };
const STAFF_FILE = { ...OFF, hr_enabled: true, hr_staff_file_enabled: true };
const BOTH = { ...STAFF_FILE, hr_leave_lessons_enabled: true };

const STAFF_ITEMS = ['staff', 'departments', 'hr', 'papers', 'paper-kinds'];
const STAFF_ACTIONS = ['staff', 'departments', 'staffPapers', 'myPapers', 'paperKinds'];
const leftOut = (names: object, values: typeof OFF) =>
  Object.keys(names).filter((name) => !offeredNames(names, values).includes(name));

describe('the names a filter of the activity log offers (docs/81 §1)', () => {
  it('while every part is off, none that only the staff module writes', () => {
    for (const off of [OFF, { ...OFF, hr_enabled: true }]) {
      expect(leftOut(entities, off)).toEqual(STAFF_ITEMS);
      expect(leftOut(actions, off)).toEqual([...STAFF_ACTIONS, 'hrConfig', 'standIn']);
    }
  });

  it('with the leave part alone, what it and the switches write', () => {
    expect(leftOut(entities, LEAVE)).toEqual(STAFF_ITEMS.filter((name) => name !== 'hr'));
    expect(leftOut(actions, LEAVE)).toEqual(STAFF_ACTIONS);
  });

  it('with the staff file alone, all but the decisions on a leave', () => {
    expect(leftOut(entities, STAFF_FILE)).toEqual([]);
    expect(leftOut(actions, STAFF_FILE)).toEqual(['standIn']);
  });

  it('with both, every name that has words', () => {
    for (const names of [entities, actions])
      expect(offeredNames(names, BOTH)).toEqual(Object.keys(names));
  });

  it('keeps the order of the texts', () => {
    const names = { teachers: 'ب', staff: 'ج', students: 'أ' };
    expect(offeredNames(names, OFF)).toEqual(['teachers', 'students']);
  });
});
