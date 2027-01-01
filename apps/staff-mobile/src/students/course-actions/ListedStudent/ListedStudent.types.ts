/** A student whose change of teacher was opened from a list, not from the file. */
export interface Listed {
  name: string;
  code: string | null;
  openFile: () => void;
}

export interface ListedStudentProps {
  listed: Listed | undefined;
}
