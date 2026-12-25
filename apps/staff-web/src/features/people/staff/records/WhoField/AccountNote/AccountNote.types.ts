export interface AccountNoteProps {
  /** An account names the person: the one the file has, or the one just chosen. */
  isNamed: boolean;
  /** The account is chosen here and not saved yet. */
  isTie: boolean;
  /** Said when there is a number and the chosen account has none. */
  lostNumber?: string | undefined;
  /** Said to whoever may not choose an account. */
  needsRight?: string | undefined;
}
