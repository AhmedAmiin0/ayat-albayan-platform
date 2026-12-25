export interface MoreActionsProps {
  /** The departments open from here for whoever cannot open them in the settings. */
  hasDepartments: boolean;
  /** How many are known to the academy and not on the list. */
  waiting: number;
  onExisting: () => void;
}
