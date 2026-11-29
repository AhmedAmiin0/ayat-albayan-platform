import { t, type TabOption } from '@ab/web-kit';
import {
  GROUP_IDS,
  groupLabel,
  isOwnedGroup,
  type ValuesGroupId,
} from '@/features/platform/settings/values/lib/value-groups-view';
import type { GroupNavValue, GroupTabsInput } from './GroupNav.types';

const v = t.settingsValues;
const FIRST_OWNED = GROUP_IDS.find(isOwnedGroup);
const startsBlock = (id: ValuesGroupId) => id === 'custom' || id === FIRST_OWNED;

function groupTab(id: ValuesGroupId, count: number): TabOption<GroupNavValue> {
  const label = groupLabel(id);
  // Groups edited on another page are named so, since the side list shows no heading for them.
  const ariaLabel = isOwnedGroup(id)
    ? v.ownedTab.replace('{name}', label).replace('{count}', String(count))
    : undefined;
  return {
    value: id,
    label,
    count,
    separatorBefore: startsBlock(id),
    ...(ariaLabel === undefined ? {} : { ariaLabel }),
  };
}

/** One group per view (docs/26b §2); «all» exists only as the result of a search or filter. */
export function groupTabs({ counts, allCount }: GroupTabsInput): TabOption<GroupNavValue>[] {
  const groups = GROUP_IDS.map((id) => groupTab(id, counts[id] ?? 0));
  const all: TabOption<GroupNavValue>[] =
    allCount === undefined ? [] : [{ value: 'all', label: v.all, count: allCount }];
  return [...all, ...groups];
}

export const navValue = (current: ValuesGroupId | null): GroupNavValue => current ?? 'all';

/** «all» is the search result, not a group: choosing it again changes nothing. */
export const pickGroup =
  (onPick: (id: ValuesGroupId) => void) =>
  (next: GroupNavValue): void => {
    if (next === 'all') return;
    onPick(next);
  };
