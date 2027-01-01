import { describe, expect, it } from 'vitest';
import { settingSection } from '../../../layout';
import { ownedKeyOfField } from '../../../ownership';
import { publicSettings } from '../../../public';
import { settingDef } from '../../../registry';
import { readSettings } from '../../../validation/validate';
import { splitSettingsPatch } from '../../../validation/patch';
import { seedEntry } from '../../../seed/seed-entries';

const ruleOf = (value: unknown) => readSettings([{ key: 'gender_rule', value }]).gender_rule;

describe('gender_rule', () => {
  it('is off when nobody chose: no row, an empty value and a broken one', () => {
    expect(readSettings([]).gender_rule).toBe(false);
    for (const value of [null, undefined, 'true', 1, '', {}, []]) expect(ruleOf(value)).toBe(false);
  });

  it('is on only by a stored true', () => {
    expect(ruleOf(false)).toBe(false);
    expect(ruleOf(true)).toBe(true);
  });

  it('is written by its own route only: a common save answers moved', () => {
    expect(ownedKeyOfField('genderRule')).toBe('gender_rule');
    expect(splitSettingsPatch({ genderRule: true })).toMatchObject({
      changes: {},
      saved: [],
      moved: ['gender_rule'],
    });
  });

  it('stands in the schedule section and is a row of its own module page', () => {
    expect(settingSection('gender_rule')).toBe('schedule');
    expect(seedEntry('gender_rule', settingDef('gender_rule'))).toMatchObject({
      module: 'scheduling',
      scope: 'module',
      default_value: false,
      ownedBy: 'gender_rule',
    });
  });

  it('is not shown without a login: the lists of teachers say it on their cards', () => {
    expect(publicSettings(readSettings([]))).not.toHaveProperty('gender_rule');
  });
});
