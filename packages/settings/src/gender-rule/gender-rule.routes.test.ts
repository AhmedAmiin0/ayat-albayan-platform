import { describe, expect, it } from 'vitest';
import {
  GENDER_RULE_REFUSED,
  genderRefusalSchema,
  genderRuleRoutes,
  genderRuleSaveSchema,
  genderRuleViewSchema,
} from '.';

describe('the contract of the rule for girls', () => {
  it('is read and saved at one address by whoever may read the settings', () => {
    const { view, save } = genderRuleRoutes;
    expect([view.method, save.method]).toEqual(['GET', 'PUT']);
    expect([view.path, save.path]).toEqual(['/settings/gender-rule', '/settings/gender-rule']);
    expect([view.permissions, save.permissions]).toEqual([['settings.read'], ['settings.read']]);
  });

  it('a save says what was seen, and is not a second yes unless it says so', () => {
    expect(genderRuleSaveSchema.parse({ on: false, seen: true })).toEqual({
      on: false,
      seen: true,
      confirmed: false,
    });
    const refused = [{ on: false }, { seen: true }, { on: 'no', seen: true }];
    expect(refused.map((body) => genderRuleSaveSchema.safeParse(body).success)).toEqual([
      false,
      false,
      false,
    ]);
    const more = { on: false, seen: true, age: 12 };
    expect(genderRuleSaveSchema.safeParse(more).success).toBe(false);
  });

  it('takes a second answer only together with what was seen of it', () => {
    const save = { on: true, seen: true };
    const second = { value: 9, seen: 0 };
    expect(genderRuleSaveSchema.parse({ ...save, second }).second).toEqual(second);
    const wrong = [{ value: 9 }, { value: -1, seen: 0 }, { value: 9.5, seen: 0 }];
    const answers = wrong.map((s) => genderRuleSaveSchema.safeParse({ ...save, second: s }));
    expect(answers.map((a) => a.success)).toEqual([false, false, false]);
  });

  it('a refusal says where the man stands; one from an older API does not', () => {
    const refusal = { code: GENDER_RULE_REFUSED, man_in: 'lessons' };
    expect(genderRefusalSchema.parse(refusal)).toEqual(refusal);
    expect(genderRefusalSchema.parse({ code: 'gender_rule' })).toEqual({ code: 'gender_rule' });
    const wrong = [{ code: 'conflict' }, { ...refusal, man_in: 'class' }];
    expect(wrong.map((body) => genderRefusalSchema.safeParse(body).success)).toEqual([
      false,
      false,
    ]);
  });

  it('answers without a change by a person as null', () => {
    const view = {
      ...{ on: true, changed: null, may_change: false },
      ...{ second: null, girls_with_man: 0 },
    };
    expect(genderRuleViewSchema.parse(view)).toEqual(view);
    expect(genderRuleViewSchema.safeParse({ ...view, girls_with_man: -1 }).success).toBe(false);
  });
});
