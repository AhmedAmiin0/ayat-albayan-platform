import type { CreateStudentValues } from '@/features/people/students/create/create-student';

export interface CreateStudentDialogProps {
  onClose: () => void;
  onDone: (notice: string) => void;
  /** Pre-filled values; given → the compact form (see CreateStudentForm). */
  initial?: Partial<CreateStudentValues>;
  /** The inbox lead this registration converts (R-LEAD-06); sent on every create and merge. */
  leadId?: string;
  title?: string;
}
