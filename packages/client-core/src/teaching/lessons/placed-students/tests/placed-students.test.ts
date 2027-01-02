import { describe, expect, it } from 'vitest';
import { onRuleOnly } from '..';

const student = (id: string, on_lesson: boolean) => ({
  ...{ id, name: id, code: null, counted: true, on_lesson },
});

describe('onRuleOnly', () => {
  it('counts who is on the weekly rule and not on the lesson; nobody until it is read', () => {
    expect(onRuleOnly([student('a', true), student('b', false)])).toBe(1);
    expect(onRuleOnly(undefined)).toBe(0);
  });
});
