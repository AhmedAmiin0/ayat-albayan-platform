import { describe, expect, it } from 'vitest';
import { SETTING_DEFAULTS } from '@ab/settings';
import { resolveRule } from '../rules.effective';
import { RULE_SETTING_KEYS, type RuleSettings } from '../rules.legacy';
import { notificationEntry } from './catalogue';
import { CALL_ENTRIES } from './catalogue.attend';

const legacy = (): RuleSettings =>
  Object.fromEntries(RULE_SETTING_KEYS.map((k) => [k, SETTING_DEFAULTS[k]])) as RuleSettings;

describe('the lesson call rows (docs/79 §5)', () => {
  it('the ring and its missed notice: bell + push to the family and the teacher', () => {
    expect(CALL_ENTRIES.map((e) => e.key)).toEqual(['lesson_call', 'lesson_call_missed']);
    for (const e of CALL_ENTRIES) {
      expect(e).toMatchObject({ pushKind: e.key, audience: 'guardian', templates: [] });
      expect([...e.alsoTo]).toEqual(['teacher']);
    }
  });

  it('resolve on with no stored row', () => {
    for (const key of ['lesson_call', 'lesson_call_missed'] as const) {
      const rule = resolveRule(notificationEntry(key), { mode: 'module', row: null, settings: legacy() });
      expect(rule).toMatchObject({ enabled: true, channels: ['bell', 'push'] });
    }
  });
});
