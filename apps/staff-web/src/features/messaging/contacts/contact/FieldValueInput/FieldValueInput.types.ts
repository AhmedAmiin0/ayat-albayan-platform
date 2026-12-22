import type { CrmField } from '@ab/shared';

export interface FieldValueInputProps {
  field: CrmField;
  value: string;
  onChange: (value: string) => void;
  label: string;
  disabled?: boolean;
}
