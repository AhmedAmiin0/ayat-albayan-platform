export type ChoiceKind = 'none' | 'remove' | 'assign';

export interface BulkChoice {
  ids: readonly string[];
  /** '' before a pick, REMOVE_CHOICE for an explicit removal, else an assistant id. */
  choice: string;
  day: string;
}

export interface BulkDialogProps {
  ids: readonly string[];
  onClose: () => void;
  onDone: (message: string) => void;
}
