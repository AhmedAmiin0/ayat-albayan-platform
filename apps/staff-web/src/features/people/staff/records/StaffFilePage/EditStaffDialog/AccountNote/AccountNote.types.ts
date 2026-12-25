export interface AccountNoteProps {
  /** An account names the person: the one the file has, or the one just chosen. */
  isNamed: boolean;
  /** The account is chosen here and not saved yet. */
  isTie: boolean;
  /** The file holds a number and the chosen account has none. */
  losesNumber: boolean;
  /** Said to whoever may not choose an account; null when there is nothing to say. */
  needsRight: string | null;
}
