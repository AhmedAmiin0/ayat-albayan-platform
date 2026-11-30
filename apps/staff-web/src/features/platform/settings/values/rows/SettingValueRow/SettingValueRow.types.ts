import type { SettingKey } from '@ab/settings';
import type { ValuesGroupId } from '@/features/platform/settings/values/lib/value-groups-view';

export interface SettingValueRowProps {
  settingKey: SettingKey;
  group: ValuesGroupId;
  groupName?: string | undefined;
}
