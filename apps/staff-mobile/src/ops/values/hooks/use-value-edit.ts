import { SETTING_DEFAULTS, type SettingKey } from '@ab/settings';
import { useState } from 'react';
import {
  confirmOf,
  draftOf,
  parseDraft,
  sameValue,
  type Draft,
} from '@/ops/values/lib/value-draft';

/** closing means closing would drop the unsaved edit. */
type SheetStage = 'edit' | 'confirm' | 'closing';

/** The value sheet's edit state: the draft, its parse against the saved value, the messages. */
export function useValueEdit(valueKey: SettingKey, saved: unknown) {
  const [draft, setDraftState] = useState<Draft>(() => draftOf(valueKey, saved));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [stage, setStage] = useState<SheetStage>('edit');
  const [typed, setTypedState] = useState('');
  const parsed = parseDraft(valueKey, draft);
  const dirty = parsed.ok
    ? !sameValue(parsed.value, saved)
    : !sameValue(draft, draftOf(valueKey, saved));
  const confirm = parsed.ok ? confirmOf(valueKey, parsed.value, saved) : null;
  const setDraft = (patch: Partial<Draft>) => {
    setDraftState((d) => ({ ...d, ...patch }));
    setError(null);
    setNotice(null);
    setStage('edit');
  };
  const setTyped = (v: string) => {
    setTypedState(v);
    setError(null);
  };
  const shown = { draft, error, notice, stage, confirm, typed, dirty, setDraft, setTyped };
  return {
    parsed,
    shown: {
      ...shown,
      /** Only puts the default into the draft; saving is separate. */
      resetDefault: () => setDraft(draftOf(valueKey, SETTING_DEFAULTS[valueKey])),
      keepEditing: () => setStage('edit'),
    },
    setError,
    setNotice,
    setStage,
    askConfirm: () => {
      setTypedState('');
      setStage('confirm');
    },
  };
}
