import { isEditableValueKey, type AcademySettings, type SettingKey } from '@ab/settings';
import { rowForm, rowUpdate } from '@/features/platform/settings/registry-form/row-form';
import type { ApiContext } from './controller-parts.types';
import type { ValuesApi } from './use-values-controller.types';

/** The context every row reads (values-context); writes need settings.write and an editable key. */
export function valuesApi({ input, saves, raw, drafts, state, saveForm }: ApiContext): ValuesApi {
  const { canWrite, entries } = input;
  return {
    settings: input.settings,
    meta: input.meta,
    canWrite,
    drafts,
    status: saves.status,
    error: (key) => {
      if (!raw.dirty(key)) return undefined;
      const r = rowUpdate(key, raw.form(key));
      return r.ok ? undefined : r.error;
    },
    save: (key) => saveForm(key, raw.form(key)),
    apply: (key, form) => {
      if (!canWrite || !isEditableValueKey(key)) return;
      drafts.put(key, form);
      saveForm(key, form);
    },
    previous: (key) => {
      const h = state.history[key];
      return h ? { value: h.prev } : undefined;
    },
    savedAt: (key) => state.history[key]?.at,
    announce: state.setSaid,
    keepMine: (key) => {
      const s = saves.status(key);
      if (s.state !== 'conflict') return;
      // The edit, or (a refetch dropped it as equal) the value the conflicting save sent.
      const form = raw.dirty(key)
        ? raw.form(key)
        : rowForm(key, s.mine as AcademySettings[SettingKey]);
      saveForm(key, form, s.conflict.version);
    },
    takeTheirs: (key) => drafts.discard(key),
    entry: (key) => entries.find((e) => e.key === key),
    describe: input.describe,
  };
}
