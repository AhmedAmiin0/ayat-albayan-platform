import type { SettingKey } from '@ab/settings';
import type { RowExtras } from '@/components/settings/fields/SettingRow';
import type { SettingsFormState } from '@/features/platform/settings/registry-form/use-settings-form';
import { RegistryNotes } from './RegistryNotes';
import { RegistryReset } from './RegistryReset';

/** The row's notes under the label and its reset button beside the control. */
export function rowExtras(
  settingKey: SettingKey,
  state: SettingsFormState,
  name: string,
): RowExtras {
  return {
    extra: <RegistryNotes settingKey={settingKey} state={state} />,
    actions: <RegistryReset settingKey={settingKey} state={state} name={name} />,
  };
}
