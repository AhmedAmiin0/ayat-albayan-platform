import { describe, expect, it } from 'vitest';
import { settingSection } from '../../../layout';
import { ownedKeyOfField } from '../../../ownership';
import { publicSettings } from '../../../public';
import { settingDef } from '../../../registry';
import { readSettings } from '../../../validation/validate';
import { splitSettingsPatch } from '../../../validation/patch';
import { seedEntry } from '../../../seed/seed-entries';
import { OWNED_VALUE_GROUPS } from '../../../value-groups/value-groups';

const ruleOf = (value: unknown) => readSettings([{ key: 'gender_rule', value }]).gender_rule;

describe('gender_rule', () => {
  it('is on when nobody chose: no row, an empty value and a broken one', () => {
    expect(readSettings([]).gender_rule).toBe(true);
    for (const value of [null, undefined, 'false', 0, '', {}, []]) expect(ruleOf(value)).toBe(true);
  });

  it('is off only by a stored false', () => {
    expect(ruleOf(false)).toBe(false);
    expect(ruleOf(true)).toBe(true);
  });

  it('is written by its own route only: a common save answers moved', () => {
    expect(ownedKeyOfField('genderRule')).toBe('gender_rule');
    expect(splitSettingsPatch({ genderRule: false })).toMatchObject({
      changes: {},
      saved: [],
      moved: ['gender_rule'],
    });
    expect(OWNED_VALUE_GROUPS.gender_rule).toEqual(['gender_rule']);
  });

  it('stands in the schedule section and is a row of its own module page', () => {
    expect(settingSection('gender_rule')).toBe('schedule');
    expect(seedEntry('gender_rule', settingDef('gender_rule'))).toMatchObject({
      module: 'scheduling',
      scope: 'module',
      default_value: true,
      ownedBy: 'gender_rule',
    });
  });

  it('is not shown without a login: the lists of teachers say it on their cards', () => {
    expect(publicSettings(readSettings([]))).not.toHaveProperty('gender_rule');
  });
});
