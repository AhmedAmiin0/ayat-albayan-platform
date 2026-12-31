import { describe, expect, it } from 'vitest';
import { FAMILY_PUSH_KINDS } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import { optionalChannels, resolveRule } from '../rules.effective';
import { RULE_SETTING_KEYS, type RuleSettings } from '../rules.legacy';
import { entryView } from './catalogue-state';
import { notificationEntry } from './catalogue';
import { FAMILY_ENTRIES } from './catalogue.family';

// The family app's pushes (docs/50 §5 item 6): on by default, bell + push, the admin's to turn off.

const legacy = (): RuleSettings =>
  Object.fromEntries(RULE_SETTING_KEYS.map((k) => [k, SETTING_DEFAULTS[k]])) as RuleSettings;
const LISTED = FAMILY_PUSH_KINDS.filter((kind) => kind !== 'meeting_live');
const channelsOf = (key: string) => (key === 'meeting_live' ? ['push'] : ['bell', 'push']);
const OFF = { enabled: false, channels: null, timing: null, number_id: null };
const BELL_ONLY = { enabled: true, channels: ['bell'], timing: null, number_id: null };

describe('the family push rows', () => {
  it('one row per family kind, named after it: the guardian, no WhatsApp', () => {
    expect(FAMILY_ENTRIES.map((e) => e.key)).toEqual([...FAMILY_PUSH_KINDS]);
    for (const e of FAMILY_ENTRIES) {
      expect(e).toMatchObject({ pushKind: e.key, audience: 'guardian', templates: [] });
      expect([...e.channels]).toEqual(channelsOf(e.key));
      expect([e.automatic, e.manual, e.locked, e.defaults.enabled]).toEqual([
        false,
        false,
        false,
        true,
      ]);
    }
  });

  it('on with no stored row; the admin turns it off, or keeps the bell row only', () => {
    for (const key of LISTED) {
      const entry = notificationEntry(key);
      const fresh = resolveRule(entry, { mode: 'module', row: null, settings: legacy() });
      expect(fresh).toMatchObject({ enabled: true, channels: ['bell', 'push'] });
      expect(resolveRule(entry, { mode: 'module', row: OFF, settings: legacy() }).enabled).toBe(
        false,
      );
      const bell = resolveRule(entry, { mode: 'module', row: BELL_ONLY, settings: legacy() });
      expect(bell.channels).toEqual(['bell']);
      expect(optionalChannels(entry)).toEqual(['push']);
    }
  });

  it('a started meeting is a push alone, with a switch and no bell to offer', () => {
    const entry = notificationEntry('meeting_live');
    const at = (row: typeof OFF | null) =>
      resolveRule(entry, { mode: 'module', row, settings: legacy() });
    expect(optionalChannels(entry)).toEqual([]);
    expect(at(null)).toMatchObject({ enabled: true, channels: ['push'] });
    expect(at(OFF).enabled).toBe(false);
  });

  it('the rule screen shows it on, held by nothing but its own switch', () => {
    const inputs = { settings: SETTING_DEFAULTS, gateReason: null, templates: new Map() };
    const view = entryView(notificationEntry('lesson_starting'), inputs);
    expect(view).toMatchObject({ state: 'on', blocker: null, audience: 'guardian' });
  });
});
