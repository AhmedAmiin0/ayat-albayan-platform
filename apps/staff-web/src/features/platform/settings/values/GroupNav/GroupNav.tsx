import { Tabs, t } from '@ab/web-kit';
import type { GroupNavProps } from './GroupNav.types';
import { groupTabs, navValue, pickGroup } from './group-tabs';

const v = t.settingsValues;

/** The side list from the shell width, a strip of 44px chips below it (the kit fihris). */
export function GroupNav({ current, counts, allCount, onPick }: GroupNavProps) {
  const tabs = groupTabs({ counts, allCount });
  const value = navValue(current);
  const onChange = pickGroup(onPick);
  return (
    <nav aria-label={v.groupsNav} className="min-w-0">
      <Tabs
        label={v.groupsNav}
        orientation="vertical"
        followSelected
        tabs={tabs}
        value={value}
        onChange={onChange}
      />
    </nav>
  );
}
