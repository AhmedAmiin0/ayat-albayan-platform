import { SettingRow } from '@/components/settings/fields/SettingRow';
import { str } from '@/features/platform/settings/registry-form/settings-form';
import type { KindRowProps } from '@/features/platform/settings/registry-form/RegistryField/RegistryField.types';
import { PickedControl } from './PickedControl';

/** A code, a time zone or text, in one setting row. */
export function RegistryControl({ def, field, words, extras, state }: KindRowProps) {
  const value = str(state.form, field);
  return (
    <SettingRow {...extras} label={words.label} hint={words.hint} error={state.errors[field]}>
      {(p) => (
        <PickedControl
          control={p}
          def={def}
          value={value}
          onValue={(v) => state.set({ [field]: v })}
        />
      )}
    </SettingRow>
  );
}
