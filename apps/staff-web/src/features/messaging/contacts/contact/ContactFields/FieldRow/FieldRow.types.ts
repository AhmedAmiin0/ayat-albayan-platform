import type { CrmField } from '@ab/shared';

export interface FieldRowProps {
  contactId: string;
  field: CrmField;
  /** The stored value; '' = none. */
  value: string;
  editable: boolean;
}
