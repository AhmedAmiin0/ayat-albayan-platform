import type { ChoiceKind } from '@/features/people/assistants/students/BulkAssign/BulkDialog/BulkDialog.types';

export interface BulkFieldsProps {
  assistants: readonly { id: string; name: string }[];
  choice: string;
  onChoice: (choice: string) => void;
  kind: ChoiceKind;
  day: string;
  onDay: (day: string) => void;
}
