import { t, type TabOption } from '@ab/web-kit';
import type { NumbersTab } from './numbers-tab.schemas';

export const NUMBERS_TABS_ID = 'numbers';

export const NUMBERS_TAB_OPTIONS: TabOption<NumbersTab>[] = [
  { value: 'numbers', label: t.metaApps.tabs.numbers },
  { value: 'apps', label: t.metaApps.tabs.apps },
];
