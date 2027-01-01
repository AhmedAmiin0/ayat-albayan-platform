import type { SettingDef } from '../../../defs';

/**
 * On: only women teach girls and women (all female students). Off: nothing is asked of anybody.
 * Only a stored true is on, so an academy that never chose goes on as it was.
 */
export const GENDER_RULE_SETTINGS = {
  gender_rule: {
    module: 'scheduling',
    group: 'schedule',
    ownedBy: 'gender_rule',
    form: false,
    patch: false,
    type: 'bool',
    default: false,
    labelKey: 'genderRule.name',
    hintKey: 'genderRule.hint',
  },
} as const satisfies Record<string, SettingDef>;
