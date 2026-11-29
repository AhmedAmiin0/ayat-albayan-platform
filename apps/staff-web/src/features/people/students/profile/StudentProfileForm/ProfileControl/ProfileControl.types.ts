import type { FieldControlProps } from '@ab/web-kit';
import type {
  FieldName,
  SelectName,
  SelectOption,
} from '@/features/people/students/profile/StudentProfileForm/StudentProfileForm.types';

export interface ProfileControlProps {
  name: FieldName;
  control: FieldControlProps;
  value: string;
  onValue: (value: string) => void;
  /** A select goes through the status pick (pause and stop open their dialogs). */
  onSelect: (name: SelectName, value: string) => void;
  options: Record<SelectName, SelectOption[]>;
}
