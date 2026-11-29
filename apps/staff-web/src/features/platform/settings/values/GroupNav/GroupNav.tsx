import { Tabs, t } from '@ab/web-kit';
import type { GroupNavProps } from './GroupNav.types';
import { groupTabs, navValue, pickGroup } from './group-tabs';

/** The side list from the shell width, a strip of 44px chips below it (the kit fihris). */
export function GroupNav({ current, counts, allCount, onPick }: GroupNavProps) {
  const tabs = groupTabs({ counts, allCount });
  const value = navValue(current);
  const onChange = pickGroup(onPick);
  const label = t.settingsValues.groupsNav;
  return (
    <nav aria-label={label} className="min-w-0">
      <Tabs
        label={label}
        orientation="vertical"
        followSelected
        tabs={tabs}
        value={value}
        onChange={onChange}
      />
    </nav>
  );
}
