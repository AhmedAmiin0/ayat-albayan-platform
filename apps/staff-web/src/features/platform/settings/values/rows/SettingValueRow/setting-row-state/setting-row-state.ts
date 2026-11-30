import { isEditableValueKey } from '@ab/settings';
import { isOwnedGroup } from '@/features/platform/settings/values/lib/value-groups-view';
import type { SettingRowInput } from './setting-row-state.types';

/** A key the API refused as module-owned (`moved`) stays text, like an owned group's key. */
export function settingRowState({ settingKey, group, state, canWrite }: SettingRowInput) {
  const owned = isOwnedGroup(group) ? group : null;
  const moved = state === 'moved';
  return {
    owned,
    moved,
    editable: owned === null && !moved && canWrite && isEditableValueKey(settingKey),
    busy: state === 'saving' || undefined,
  };
}
