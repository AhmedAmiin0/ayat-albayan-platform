import type { SettingKey } from '@ab/settings';
import type { SettingsFormState } from '@/features/platform/settings/registry-form/use-settings-form';

export interface RegistryResetProps {
  settingKey: SettingKey;
  state: SettingsFormState;
  name: string;
}
