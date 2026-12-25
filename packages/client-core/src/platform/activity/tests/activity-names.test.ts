import ar from '@ab/shared/i18n/ar.json';
import { describe, expect, it } from 'vitest';
import { offeredNames } from '../activity-names';

const { entities, actions } = ar.activity;
const leftOut = (names: object) =>
  Object.keys(names).filter((name) => !offeredNames(names, false).includes(name));

describe('the names a filter of the activity log offers (docs/81 §1)', () => {
  it('while the staff file is off, none that only the staff module writes', () => {
    expect(leftOut(entities)).toEqual(['staff', 'departments', 'hr', 'papers', 'paper-kinds']);
    expect(leftOut(actions)).toEqual([
      'staff',
      'departments',
      'staffPapers',
      'myPapers',
      'paperKinds',
    ]);
  });

  it('while it is on, every name that has words', () => {
    for (const names of [entities, actions])
      expect(offeredNames(names, true)).toEqual(Object.keys(names));
  });

  it('keeps the order of the texts', () => {
    const names = { teachers: 'ب', staff: 'ج', students: 'أ' };
    expect(offeredNames(names, false)).toEqual(['teachers', 'students']);
  });
});
