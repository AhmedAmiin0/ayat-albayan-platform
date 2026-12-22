import type { CrmField } from '@ab/shared';

export interface FieldValueInputProps {
  field: CrmField;
  /** The text the API keeps; '' while none. */
  value: string;
  onChange: (value: string) => void;
  /** The server's «now»: an empty date opens on that day in the viewer's zone. */
  serverNow: string | null;
}
