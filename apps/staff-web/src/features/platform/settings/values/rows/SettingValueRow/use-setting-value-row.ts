import { settingText } from '@/components/settings/search/setting-text';
import { isModified } from '@/features/platform/settings/registry-form/row-form';
import { useRowIds } from '@/features/platform/settings/values/editors/editor-props';
import {
  rowDescription,
  settingTarget,
} from '@/features/platform/settings/values/description/row-description';
import { valueText } from '@/features/platform/settings/values/lib/value-format';
import { useValues } from '@/features/platform/settings/values/values-context';
import type { SettingValueRowProps } from './SettingValueRow.types';
import { settingRowState } from './setting-row-state';

export function useSettingValueRow({ settingKey, group }: SettingValueRowProps) {
  const api = useValues();
  const words = settingText(settingKey);
  const { owned, moved, editable, busy } = settingRowState({
    settingKey,
    group,
    state: api.status(settingKey).state,
    canWrite: api.canWrite,
  });
  const dirty = editable && api.drafts.dirty(settingKey);
  const stored = valueText(settingKey, api.settings[settingKey]);
  const target = settingTarget(settingKey);
  return {
    ids: useRowIds(),
    words,
    owned,
    moved,
    editable,
    dirty,
    stored,
    busy,
    hint: rowDescription(api, target, words.hint),
    describe: () => api.describe(target),
    modified: isModified(settingKey, api.settings),
    meta: api.meta[settingKey],
    unsavedWas: dirty ? stored : undefined,
  };
}
