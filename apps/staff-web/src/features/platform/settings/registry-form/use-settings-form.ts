import type { AcademySettings, SettingKey } from '@ab/settings';
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { CONFIG_QUERY_KEYS } from '@/lib/settings/query-keys';
import { updateSettings } from '@/lib/settings/settings-api';
import { isDefault, isDirty, resetPatch } from './settings-dirty';
import {
  FORM_KEYS,
  settingsForm,
  settingsUpdate,
  type SettingsErrors,
  type SettingsForm,
} from './settings-form';
import { saveOutcome } from './save-outcome';
import { afterSave, changedKeys, refreshed, type FormPair } from './settings-scope';

export interface SettingsFormState {
  form: SettingsForm;
  /** The last saved values, which the dirty mark compares against. */
  initial: SettingsForm;
  dirty: (key: SettingKey) => boolean;
  atDefault: (key: SettingKey) => boolean;
  /** Back to the setting's default, unsaved until the admin saves. */
  reset: (key: SettingKey) => void;
  errors: SettingsErrors;
  set: (patch: SettingsForm) => void;
  /** Validates the changed fields, then one PATCH /settings with them; errors stay on fields. */
  submit: () => void;
  /** The page's keys changed and not saved yet (for the leave guard). */
  changed: SettingKey[];
  saving: boolean;
  failed: boolean;
}

export interface SettingsFormOptions {
  /** The keys this page shows and saves (default: every form key). */
  keys?: readonly SettingKey[];
  /** After a save; `moved` lists the sent keys another page owns (the API did not write them). */
  onSaved: (result: { moved: SettingKey[] }) => void;
}

const REFRESHED = [
  CONFIG_QUERY_KEYS.settings,
  CONFIG_QUERY_KEYS.settingsMeta,
  CONFIG_QUERY_KEYS.publicConfig,
];

const refreshSettings = (queryClient: QueryClient) => {
  for (const queryKey of REFRESHED) void queryClient.invalidateQueries({ queryKey });
};

/** The form and its baseline; a refetch that brings new settings refreshes both. */
function useFormPair(settings: AcademySettings) {
  const [pair, setPair] = useState<FormPair>(() => {
    const form = settingsForm(settings);
    return { form, initial: form };
  });
  const seen = useRef(settings);
  useEffect(() => {
    if (seen.current === settings) return;
    seen.current = settings;
    setPair((p) => refreshed(p, settingsForm(settings)));
  }, [settings]);
  return [pair, setPair] as const;
}

/** Save sends only the page's changed keys, so values saved elsewhere are never overwritten. */
export function useSettingsForm(
  settings: AcademySettings,
  options: SettingsFormOptions,
): SettingsFormState {
  const keys = options.keys ?? FORM_KEYS;
  const queryClient = useQueryClient();
  const [pair, setPair] = useFormPair(settings);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const save = useMutation({ mutationFn: updateSettings });
  const set = (patch: SettingsForm) => setPair((p) => ({ ...p, form: { ...p.form, ...patch } }));
  const changed = changedKeys(keys, pair);
  const submit = () => {
    const result = settingsUpdate(pair.form, changed);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    const sent = changed;
    if (sent.length === 0) {
      options.onSaved({ moved: [] });
      return;
    }
    const snapshot = pair.form;
    save.mutate(result.value, {
      onSuccess: (res: unknown) => {
        const outcome = saveOutcome(res, sent);
        setErrors(outcome.errors);
        setPair((p) => afterSave(p, outcome.written, snapshot));
        refreshSettings(queryClient);
        if (outcome.notify) options.onSaved({ moved: outcome.moved });
      },
    });
  };
  return {
    form: pair.form,
    initial: pair.initial,
    dirty: (key) => isDirty(key, pair.form, pair.initial),
    atDefault: (key) => isDefault(key, pair.form),
    reset: (key) => set(resetPatch(key)),
    errors,
    set,
    submit,
    changed,
    saving: save.isPending,
    failed: save.isError,
  };
}
