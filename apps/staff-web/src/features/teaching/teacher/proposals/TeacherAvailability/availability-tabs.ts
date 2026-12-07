import { t, type TabOption } from '@ab/web-kit';
import type { AvailabilityTab } from './availability-tab.schemas';

export const AVAILABILITY_TABS_ID = 'teacher-availability';

export const availabilityTabs = (timeOff?: number): TabOption<AvailabilityTab>[] => [
  { value: 'weekly', label: t.availability.weeklyTab },
  { value: 'timeOff', label: t.availability.timeOff, count: timeOff },
];

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const availabilityTabSearchOf = (tab: AvailabilityTab) => ({
  tab: tab === 'weekly' ? undefined : tab,
});
