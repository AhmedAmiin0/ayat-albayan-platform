import { Field, Select, t } from '@ab/web-kit';
import type { MetaAppPickerProps } from './MetaAppPicker.types';
import { useMetaAppPicker } from './use-meta-app-picker';

/** The number form's Facebook settings: a saved app, or none (the number's own settings). */
export function MetaAppPicker({ value, onChange }: MetaAppPickerProps) {
  const { options } = useMetaAppPicker();
  return (
    <Field label={t.metaApps.picker.label} hint={t.metaApps.picker.hint}>
      {(control) => (
        <Select {...control} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
