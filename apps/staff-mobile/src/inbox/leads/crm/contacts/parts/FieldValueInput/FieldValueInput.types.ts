import type { CrmField } from '@ab/shared';

export interface FieldValueInputProps {
  field: CrmField;
  /** The text the API keeps; '' while none. */
  value: string;
  onChange: (value: string) => void;
}
