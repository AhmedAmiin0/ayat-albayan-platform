import { SETTING_DEFAULTS } from '@ab/settings';
import type { ShortLinkRules } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { linkOwnersOf, linkRulesOf } from './link-rules';

const rules: ShortLinkRules = { defaultDays: 10, purgeDays: 14, hosts: ['meet.google.com'] };
const row = { createdBy: { id: 'o1', name: 'Owner One', role: 'sales' } };

describe('linkRulesOf', () => {
  it('the days the server uses', () => {
    expect(linkRulesOf(rules)).toEqual({ defaultDays: 10, purgeDays: 14 });
  });

  it("no answer yet, or an api without the route: the settings' own defaults, 7 and 30", () => {
    expect(linkRulesOf(undefined)).toEqual({ defaultDays: 7, purgeDays: 30 });
    expect(SETTING_DEFAULTS.short_link_default_days).toBe(7);
    expect(SETTING_DEFAULTS.short_link_purge_days).toBe(30);
  });
});

describe('linkOwnersOf', () => {
  it('everyone the server names, also who has no link on the loaded page', () => {
    const owners = [{ id: 'o2', name: 'Owner Two' }];
    expect(linkOwnersOf({ ...rules, owners }, [row])).toEqual(owners);
  });

  it('no list from the server: the owners on the loaded rows', () => {
    expect(linkOwnersOf(rules, [row])).toEqual([{ id: 'o1', name: 'Owner One' }]);
    expect(linkOwnersOf(undefined, [row])).toEqual([{ id: 'o1', name: 'Owner One' }]);
  });
});
