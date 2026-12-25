import type { GenderRuleView } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { genderRuleSaveError, ruleAnswer, ruleLines, showsGirls } from '../gender-rule-lines';
import { ApiError } from '../../../../core/http';
import { ruleWords as words } from './rule-words';

const view = (over: Partial<GenderRuleView> = {}): GenderRuleView => ({
  ...{ on: true, changed: null, may_change: true, second: null, girls_with_man: 3 },
  ...over,
});
const lines = (now: Partial<GenderRuleView>, chosen: boolean) =>
  ruleLines({ view: view(now), chosen, words });

describe('what the page says under the two answers (R-OPEN-03)', () => {
  it('names each answer', () => {
    expect([ruleAnswer(true, words), ruleAnswer(false, words)]).toEqual(['WOMEN', 'BOTH']);
  });

  it('says how many girls a man teaches and where they stand while nothing else is chosen', () => {
    expect(lines({}, true)).toEqual(['GIRLS 3']);
    expect(lines({ girls_with_man: 0 }, true)).toEqual([]);
    expect(lines({ on: false }, false)).toEqual([]);
  });

  it('says what a stricter and a looser answer change, one line for each thing', () => {
    expect(lines({ on: false }, true)).toEqual(['ONLY WOMEN SHOW', 'GIRLS 3']);
    expect(lines({ on: false, girls_with_man: 0 }, true)).toEqual(['ONLY WOMEN SHOW']);
    expect(lines({}, false)).toEqual(['BOTH SHOW', 'FILTER GOES']);
  });

  it('leads to the girls after a save only while the filter exists and somebody is in it', () => {
    expect(showsGirls(view())).toBe(true);
    expect(showsGirls(view({ girls_with_man: 0 }))).toBe(false);
    expect(showsGirls(view({ on: false }))).toBe(false);
  });
});

describe('a refused save of the rule', () => {
  const said = (error: unknown) =>
    genderRuleSaveError(error, { on: false, words, failed: 'FAILED' });

  it('says who may change it, and that somebody else has changed it meanwhile', () => {
    expect(said(new ApiError(403, { code: 'system_admin_only' }))).toBe('HOLDER');
    expect(said(new ApiError(409, { code: 'gender_rule_changed' }))).toBe('NOW BOTH');
  });

  it('is the common failure for everything else', () => {
    expect(said(new ApiError(428, { code: 'confirmation_required' }))).toBe('FAILED');
    expect(said(new ApiError(500))).toBe('FAILED');
    expect(said(new Error('network'))).toBe('FAILED');
  });
});
