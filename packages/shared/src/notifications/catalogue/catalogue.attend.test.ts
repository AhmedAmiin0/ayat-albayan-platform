import { describe, expect, it } from 'vitest';
import { SETTING_DEFAULTS } from '@ab/settings';
import { resolveRule } from '../rules.effective';
import { RULE_SETTING_KEYS, type RuleSettings } from '../rules.legacy';
import { notificationEntry } from './catalogue';
import { ATTEND_ENTRIES } from './catalogue.attend';

const legacy = (): RuleSettings =>
  Object.fromEntries(RULE_SETTING_KEYS.map((k) => [k, SETTING_DEFAULTS[k]])) as RuleSettings;

const KEYS = ['lesson_attend_ask', 'lesson_attend_ring', 'lesson_ring_call'] as const;

describe('the lesson attendance rows (docs/76 §6, §9)', () => {
  it('the ask and the rings: bell + push, the guardian, also the teacher, on by default', () => {
    expect(ATTEND_ENTRIES.map((e) => e.key)).toEqual(KEYS);
    for (const e of ATTEND_ENTRIES) {
      expect(e).toMatchObject({ pushKind: e.key, audience: 'guardian', templates: [] });
      expect([...e.channels]).toEqual(['bell', 'push']);
      expect([...e.alsoTo]).toEqual(['teacher']);
      const flags = [e.automatic, e.manual, e.locked, e.defaults.enabled];
      expect(flags).toEqual([false, false, false, true]);
    }
  });

  it('are in the catalogue and resolve on with no stored row', () => {
    for (const key of KEYS) {
      const rule = resolveRule(notificationEntry(key), { mode: 'module', row: null, settings: legacy() });
      expect(rule).toMatchObject({ enabled: true, channels: ['bell', 'push'] });
    }
  });
});
