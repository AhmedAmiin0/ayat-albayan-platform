import type { CrmField } from '@ab/shared';

export interface FieldDialogProps {
  /** null: a new field. The kind of an existing field never changes. */
  field: CrmField | null;
  onClose: () => void;
}

/** The form's values: the kind as the select holds it, the choices as typed. */
export interface FieldValues {
  name: string;
  kind: string;
  choices: string;
}
