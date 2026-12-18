export interface TeamNowProps {
  /** The person the list is filtered to; undefined = the whole team. */
  assignee: string | undefined;
  /** The unassigned tab is on: its chip shows picked. */
  unassigned: boolean;
  onPerson: (who: string | undefined) => void;
  onUnassigned: () => void;
}
