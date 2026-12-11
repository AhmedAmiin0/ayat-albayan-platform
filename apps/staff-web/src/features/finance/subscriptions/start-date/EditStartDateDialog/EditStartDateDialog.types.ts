export interface StartDatePackage {
  id: string;
  /** YYYY-MM-DD. */
  starts_on: string;
  lessons_used_before?: number | undefined;
}

export interface EditStartDateDialogProps {
  pkg: StartDatePackage;
  onClose: () => void;
  onSaved: () => void;
}
