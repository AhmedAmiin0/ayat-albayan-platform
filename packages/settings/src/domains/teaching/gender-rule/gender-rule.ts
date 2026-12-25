import type { SettingDef } from '../../../defs';

/**
 * On: only women teach girls and women (all female students). Off: men may too, when a person
 * chooses one. Only a stored false is off.
 */
export const GENDER_RULE_SETTINGS = {
  gender_rule: {
    module: 'scheduling',
    group: 'schedule',
    ownedBy: 'gender_rule',
    form: false,
    patch: false,
    type: 'bool',
    default: true,
    labelKey: 'genderRule.name',
    hintKey: 'genderRule.hint',
  },
} as const satisfies Record<string, SettingDef>;
