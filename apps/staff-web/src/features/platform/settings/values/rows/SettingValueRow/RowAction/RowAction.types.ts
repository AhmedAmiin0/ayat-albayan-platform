import type { SettingKey } from '@ab/settings';

export interface RowActionProps {
  settingKey: SettingKey;
  label: string;
  editable: boolean;
}
