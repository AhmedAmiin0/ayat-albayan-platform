export interface SubmitStateInput {
  label: string | undefined;
  busyLabel?: string | undefined;
  /** Off while every value is still its default: nothing to save yet. */
  changesOnly?: boolean | undefined;
  /** Off while the form says it cannot be sent yet (a rule it shows as the user types). */
  blocked?: boolean | undefined;
}
