import type { SettingDef, SettingKey } from '@ab/settings';
import type { RowExtras, SettingRowProps } from '@/components/settings/fields/SettingRow';
import type { settingText } from '@/components/settings/search/setting-text';
import type { SettingsFormState } from '@/features/platform/settings/registry-form/use-settings-form';

export interface RegistryFieldProps {
  settingKey: SettingKey;
  state: SettingsFormState;
}

export type SettingWords = ReturnType<typeof settingText>;

export type ControlProps = Parameters<SettingRowProps['children']>[0];

/** What a kind's row needs: its definition, form field, texts, row extras and the form. */
export interface KindRowProps {
  def: SettingDef;
  field: string;
  words: SettingWords;
  extras: RowExtras;
  state: SettingsFormState;
}
