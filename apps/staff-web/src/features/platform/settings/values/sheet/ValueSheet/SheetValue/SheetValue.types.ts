import type { SettingKey } from '@ab/settings';
import type { RowIds } from '@/features/platform/settings/values/editors/editor-props';

export interface SheetValueProps {
  settingKey: SettingKey;
  ids: RowIds;
  editable: boolean;
}
