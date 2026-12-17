import type { TabIconName } from '../tab-icons';

export interface TabItem {
  /** The route segment of the tab (folder or file under the layout). */
  name: string;
  title: string;
  icon: TabIconName;
  /** The held role lacks the permission: the tab leaves the bar (permission-aware nav). */
  hidden?: boolean;
  /** Not drawn on the bar: a route of the navigator that keeps this other tab lit. */
  under?: string;
  /** Count text on the tab (already formatted); none, no badge. */
  badge?: string;
}

export interface AppNativeTabsProps {
  tabs: readonly TabItem[];
}
