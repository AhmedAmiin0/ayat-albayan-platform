import { settingDef } from '@ab/settings';
import { rowForm } from '@/features/platform/settings/registry-form/row-form';
import { useRowSaves } from '@/features/platform/settings/values/hooks/use-row-saves';
import { useTrackedDrafts } from '@/features/platform/settings/values/hooks/use-tracked-drafts';
import {
  confirmKind,
  type ConfirmKind,
} from '@/features/platform/settings/values/sheet/value-confirm';
import { useControllerState } from './use-controller-state';
import type { ControllerInput, SavedNote } from './use-values-controller.types';
import { valuesApi } from './values-api';
import { commitWith, saveFormWith } from './values-commit';

export { confirmKind, type ConfirmKind };

export function useValuesController(input: ControllerInput) {
  const { settings, canWrite } = input;
  const saves = useRowSaves();
  const { raw, drafts } = useTrackedDrafts(settings, saves);
  const state = useControllerState();
  const { pending, setPending, note, setNote } = state;
  const commit = commitWith({ settings, saves, raw, state });
  const saveForm = saveFormWith({ settings, canWrite, state, commit });
  const api = valuesApi({ input, saves, raw, drafts, state, saveForm });
  const cancel = () => {
    // A switch that was not confirmed goes back to its stored state.
    if (pending && settingDef(pending.key).type === 'bool') raw.discard(pending.key);
    setPending(null);
  };
  const confirm = (confirmText?: string) => {
    if (!pending) return;
    setPending(null);
    void commit(pending.key, { value: pending.value, version: pending.version, confirmText });
  };
  const undo = (n: SavedNote) => {
    setNote(null);
    api.apply(n.key, rowForm(n.key, n.prev));
  };
  const dismissNote = () => setNote(null);
  return { api, pending, cancel, confirm, note, dismissNote, undo, said: state.said };
}
