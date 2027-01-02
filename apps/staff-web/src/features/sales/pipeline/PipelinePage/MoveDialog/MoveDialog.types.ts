/** One stage of the move dialog, worded for the viewer (a lead status or a custom stage). */
export interface MoveRow {
  key: string;
  label: string;
  /** current and refused: a plain row with this text (never a disabled button). */
  text: string | null;
  /** action: what it opens and what happens next, under its button. */
  opens: string | null;
  note: string | null;
}

/** The confirm that replaces the stage list inside the same dialog. */
export interface MoveConfirm {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface MoveDialogProps {
  title: string;
  /** One sentence instead of the stages (a locked lead card). */
  locked: string | null;
  confirm: MoveConfirm | null;
  rows: readonly MoveRow[];
  pending: boolean;
  /** Why the last move did not land, worded; a new attempt clears it. */
  error: string | null;
  onPick: (key: string) => void;
  onClose: () => void;
}
