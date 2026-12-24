import type { HrSettingsView } from '@ab/shared';

/** What each tab's own page is given. */
export interface TabPageProps {
  settings: HrSettingsView;
  /** The «new» button beside the tabs was pressed: the page opens its empty form. */
  adding: boolean;
  onAdded: () => void;
}
