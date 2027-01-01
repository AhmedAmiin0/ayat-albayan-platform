/** A student whose change of teacher was opened from a list, not from the file. */
export interface Listed {
  name: string;
  code: string | null;
  openFile: () => void;
}

export interface MoveFailedProps {
  error: Error;
  /** Absent where the page is the student's file. */
  listed: Listed | undefined;
}
