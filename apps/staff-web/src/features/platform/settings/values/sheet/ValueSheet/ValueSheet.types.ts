import type { SettingKey } from '@ab/settings';

export interface ValueSheetProps {
  settingKey: SettingKey;
  onClose: () => void;
}
