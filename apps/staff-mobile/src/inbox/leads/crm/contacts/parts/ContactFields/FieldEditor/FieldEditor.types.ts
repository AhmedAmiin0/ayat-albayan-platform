import type { CrmField } from '@ab/shared';

export interface FieldEditorProps {
  field: CrmField;
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  onClear: () => void;
  onCancel: () => void;
  busy: boolean;
  serverNow: string | null;
}
