export interface NewPersonDialogProps {
  onClose: () => void;
  onOpen: (staffId: string) => void;
}

export interface NewPersonValues {
  /** Which candidate, by key; empty for somebody without an account. */
  who: string;
  own_name: string;
  job_title: string;
  department_id: string;
  work_kind: string;
  started_on: string;
}
