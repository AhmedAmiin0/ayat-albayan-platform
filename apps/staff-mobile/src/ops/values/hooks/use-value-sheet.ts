import type { SettingKey } from '@ab/settings';
import { t } from '@ab/mobile-kit';
import { ascii } from '@/ops/shared/ascii-digits';
import { useValueEdit } from './use-value-edit';
import { useValueSend } from './use-value-send';

interface ValueSheetOptions {
  valueKey: SettingKey;
  /** The value GET /settings holds now. */
  saved: unknown;
  /** Called after the server wrote the save. */
  onSaved: () => void;
  onClose: () => void;
}

/** The sheet's editor: draft, validation, the confirmations, one-key save, the close question. */
export function useValueSheet({ valueKey, saved, onSaved, onClose }: ValueSheetOptions) {
  const edit = useValueEdit(valueKey, saved);
  const { parsed, shown } = edit;
  const { send, saving } = useValueSend({
    valueKey,
    done: () => {
      onSaved();
      onClose();
    },
    back: (n) => {
      edit.setStage('edit');
      edit.setNotice(n);
    },
    failed: edit.setNotice,
  });
  const submit = () => {
    if (!parsed.ok) {
      edit.setError(parsed.error);
      return;
    }
    if (!shown.dirty) {
      onClose();
      return;
    }
    if (shown.confirm === null) {
      send(parsed.value);
      return;
    }
    edit.askConfirm();
  };
  const confirmSave = () => {
    if (!parsed.ok) return;
    if (shown.confirm === 'typed' && ascii(shown.typed) !== String(parsed.value)) {
      edit.setError(t.mobileValues.typedMismatch);
      return;
    }
    send(parsed.value);
  };
  const requestClose = () => (shown.dirty && !saving ? edit.setStage('closing') : onClose());

  return { ...shown, saving, submit, confirmSave, requestClose, close: onClose };
}

export type ValueSheetState = ReturnType<typeof useValueSheet>;
