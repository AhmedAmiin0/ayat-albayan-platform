import type { OwnedValueGroupId, SettingKey } from '@ab/settings';
import type { RowIds } from '@/features/platform/settings/values/editors/editor-props';

export interface RowValueProps {
  settingKey: SettingKey;
  ids: RowIds;
  editable: boolean;
  owned: OwnedValueGroupId | null;
  moved: boolean;
  stored: string;
}
