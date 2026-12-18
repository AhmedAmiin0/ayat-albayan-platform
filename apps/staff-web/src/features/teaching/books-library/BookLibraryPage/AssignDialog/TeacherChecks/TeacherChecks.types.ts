interface TeacherCheck {
  id: string;
  label: string;
  checked: boolean;
}

export interface TeacherChecksProps {
  teachers: readonly TeacherCheck[];
  onToggle: (id: string, on: boolean) => void;
}
