import type { SettingKey } from '@ab/settings';
import type { RowStatus } from '@/features/platform/settings/values/hooks/use-row-saves';
import type { ValuesGroupId } from '@/features/platform/settings/values/lib/value-groups-view';

export interface SettingRowInput {
  settingKey: SettingKey;
  group: ValuesGroupId;
  state: RowStatus['state'];
  canWrite: boolean;
}
