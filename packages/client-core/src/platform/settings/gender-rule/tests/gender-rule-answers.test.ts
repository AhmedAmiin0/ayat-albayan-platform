import { describe, expect, it, vi } from 'vitest';
import { ruleAnswerKey, pickRuleAnswer, ruleOptions } from '../gender-rule-answers';
import { ruleWords as words } from './rule-words';

describe('the two answers both apps show (R-OPEN-03)', () => {
  it('names them in the words of the signed-in person, the stricter one first', () => {
    expect(ruleOptions(words)).toEqual([
      { value: 'women', label: 'WOMEN' },
      { value: 'both', label: 'BOTH' },
    ]);
  });

  it('marks the picked one', () => {
    expect([ruleAnswerKey(true), ruleAnswerKey(false)]).toEqual(['women', 'both']);
  });

  it('gives a pick to the editor, but not while a save is on its way', () => {
    const choose = vi.fn();
    pickRuleAnswer({ isSaving: false, choose }, 'both');
    pickRuleAnswer({ isSaving: false, choose }, 'women');
    expect(choose.mock.calls).toEqual([[false], [true]]);
    pickRuleAnswer({ isSaving: true, choose }, 'both');
    expect(choose).toHaveBeenCalledTimes(2);
  });
});
