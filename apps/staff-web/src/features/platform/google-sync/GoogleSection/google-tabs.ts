import type { GoogleStatusView } from '@ab/catalog';
import { t, type TabOption } from '@ab/web-kit';
import type { GoogleTab } from './google-tab.schemas';

const words = t.googleSync.tabs;

export const GOOGLE_TABS_ID = 'google-sync';

/** The log tab carries the failed items as its badge; none when nothing failed. */
export function googleTabs(counts: GoogleStatusView['counts'] | undefined): TabOption<GoogleTab>[] {
  const failed = counts?.failed ?? 0;
  const log = { value: 'log' as const, label: words.log };
  return [
    { value: 'connection', label: words.connection },
    { value: 'teachers', label: words.teachers },
    { value: 'students', label: words.students },
    failed > 0 ? { ...log, badge: failed } : log,
  ];
}

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const googleTabSearchOf = (tab: GoogleTab) => ({
  tab: tab === 'connection' ? undefined : tab,
});
