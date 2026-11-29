import { t } from '@ab/web-kit';
import { describe, expect, it, vi } from 'vitest';
import { GROUP_IDS, groupLabel, isOwnedGroup } from '@/features/platform/settings/values/lib/value-groups-view';
import { groupTabs, navValue, pickGroup } from '@/features/platform/settings/values/GroupNav/group-tabs';

const v = t.settingsValues;
const counts = Object.fromEntries(GROUP_IDS.map((id, i) => [id, i]));

describe('groupTabs', () => {
  it('lists every group in order with its count and no «all» tab outside a search', () => {
    const tabs = groupTabs({ counts });
    expect(tabs.map((tab) => tab.value)).toEqual([...GROUP_IDS]);
    expect(tabs[1]?.count).toBe(1);
    expect(tabs[0]?.label).toBe(groupLabel(GROUP_IDS[0] ?? 'schedule'));
  });

  it('puts «all» first with the result count while searching', () => {
    const tabs = groupTabs({ counts, allCount: 7 });
    expect(tabs[0]).toMatchObject({ value: 'all', label: v.all, count: 7 });
    expect(tabs).toHaveLength(GROUP_IDS.length + 1);
  });

  it('separates the custom values and the first group managed elsewhere', () => {
    const tabs = groupTabs({ counts });
    const split = tabs.filter((tab) => tab.separatorBefore).map((tab) => tab.value);
    expect(split).toEqual(['custom', GROUP_IDS.find(isOwnedGroup)]);
  });

  it('names a group managed elsewhere as such, keeping its count', () => {
    const owned = groupTabs({ counts }).find((tab) => tab.value === 'google');
    const count = String(counts.google);
    expect(owned?.ariaLabel).toBe(
      v.ownedTab.replace('{name}', groupLabel('google')).replace('{count}', count),
    );
    expect(groupTabs({ counts }).find((tab) => tab.value === 'custom')?.ariaLabel).toBeUndefined();
  });

  it('a missing count reads as zero', () => {
    expect(groupTabs({ counts: {} })[0]?.count).toBe(0);
  });
});

describe('navValue', () => {
  it('is «all» while the all-results view is shown, else the group', () => {
    expect(navValue(null)).toBe('all');
    expect(navValue('reports')).toBe('reports');
  });
});

describe('pickGroup', () => {
  it('passes a group on and ignores «all»', () => {
    const onPick = vi.fn();
    pickGroup(onPick)('all');
    pickGroup(onPick)('reports');
    expect(onPick.mock.calls).toEqual([['reports']]);
  });
});
