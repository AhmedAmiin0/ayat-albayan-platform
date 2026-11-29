import { isEditableValueKey, VALUE_CONFIRM } from '@ab/settings';
import { useState } from 'react';
import { settingText } from '@/components/settings/search/setting-text';
import { useClock } from '@ab/web-kit';
import { useRowIds } from '@/features/platform/settings/values/editors/editor-props';
import { useSheetDescription } from '@/features/platform/settings/values/description/use-sheet-description';
import { boundsText } from '@/features/platform/settings/values/lib/value-format';
import { useValues } from '@/features/platform/settings/values/values-context';
import { useCloseOnSave } from '@/features/platform/settings/values/sheet/use-close-on-save';
import type { ValueSheetProps } from './ValueSheet.types';

export function useValueSheet({ settingKey, onClose }: ValueSheetProps) {
  const api = useValues();
  const [asking, setAsking] = useState(false);
  const status = api.status(settingKey).state;
  const editable = api.canWrite && isEditableValueKey(settingKey) && status !== 'moved';
  const dirty = api.drafts.dirty(settingKey);
  const confirm = VALUE_CONFIRM[settingKey];
  useCloseOnSave(api.savedAt(settingKey), onClose);
  const close = () => (editable && dirty ? setAsking(true) : onClose());
  const save = () => (dirty ? api.save(settingKey) : onClose());
  const discard = () => {
    api.drafts.discard(settingKey);
    onClose();
  };
  return {
    api,
    clock: useClock(),
    ids: useRowIds(),
    words: settingText(settingKey),
    status,
    editable,
    bounds: boundsText(settingKey),
    confirm,
    description: useSheetDescription(settingKey, Boolean(confirm)),
    asking,
    keep: () => setAsking(false),
    close,
    save,
    discard,
  };
}
