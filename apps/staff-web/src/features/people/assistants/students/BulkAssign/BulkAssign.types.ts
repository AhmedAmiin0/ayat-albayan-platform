import type { StudentPick } from '@/features/people/assistants/students/use-student-pick';

export interface BulkAssignProps {
  pick: StudentPick;
  onDone: (message: string) => void;
}
