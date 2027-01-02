import type { HrSettingsView } from '@ab/shared';

/** What each tab's own page is given. */
export interface TabPageProps extends AddingProps {
  settings: HrSettingsView;
}

export interface AddingProps {
  /** The «new» button over the table was pressed: its empty form opens. */
  adding: boolean;
  onAdded: () => void;
}
