import type { ShapeField } from '@ab/settings';
import type { SettingsFormState } from '@/features/platform/settings/registry-form/use-settings-form';

export interface ShapeInputProps {
  /** The row's `useId()`: each box's id and the shared error's id start with it. */
  rowId: string;
  /** The setting's form field; each box's own field id is built from it. */
  field: string;
  shape: ShapeField;
  invalid: boolean;
  state: SettingsFormState;
}
