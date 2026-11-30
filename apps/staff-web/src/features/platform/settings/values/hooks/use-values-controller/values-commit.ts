import { isEditableValueKey, type AcademySettings, type SettingKey } from '@ab/settings';
import { settingText } from '@/components/settings/search/setting-text';
import { t } from '@ab/web-kit';
import { rowUpdate } from '@/features/platform/settings/registry-form/row-form';
import type { SaveEnd, SaveInput } from '@/features/platform/settings/values/hooks/use-row-saves';
import { confirmKind } from '@/features/platform/settings/values/sheet/value-confirm';
import type { Commit, CommitContext, SaveForm, SaveFormContext } from './controller-parts.types';

const v = t.settingsValues;

interface Ended {
  ctx: CommitContext;
  key: SettingKey;
  save: SaveInput;
  prev: AcademySettings[SettingKey];
  name: string;
}

const AFTER: Record<SaveEnd, (e: Ended) => void> = {
  failed: ({ ctx, name }) => ctx.state.setSaid(v.saveErrorNamed.replace('{name}', name)),
  // The server wants the typed number (its stored value differs from ours): ask for it.
  confirm: ({ ctx, key, save }) =>
    ctx.state.setPending({ key, kind: 'typed', value: save.value, version: save.version }),
  // The conflict row is an alert: it announces itself.
  conflict: () => undefined,
  // Refused as owned by a module page: the edit is no longer pending here.
  moved: ({ ctx, key }) => {
    ctx.raw.discard(key);
    ctx.state.setSaid(v.moved);
  },
  saved: ({ ctx, key, prev, name }) => {
    ctx.raw.discard(key);
    const at = Date.now();
    ctx.state.setHistory((all) => ({ ...all, [key]: { prev, at } }));
    ctx.state.setNote({ key, prev, id: at });
    // The undo toast is not a live region: this line is the one announcement of the save.
    ctx.state.setSaid(v.savedNamed.replace('{name}', name));
  },
};

/** Runs one row's save and reacts to how it ended. */
export const commitWith =
  (ctx: CommitContext): Commit =>
  async (key, save) => {
    const prev = ctx.settings[key];
    const name = settingText(key).label;
    const end = await ctx.saves.run(key, save);
    AFTER[end]({ ctx, key, save, prev, name });
  };

/** Validates the row, asks first when the registry says so, then commits it. */
export const saveFormWith =
  ({ settings, canWrite, state, commit }: SaveFormContext): SaveForm =>
  (key, form, version) => {
    if (!canWrite || !isEditableValueKey(key)) return;
    const r = rowUpdate(key, form);
    if (!r.ok) {
      state.setSaid(r.error);
      return;
    }
    const kind = confirmKind(key, r.value, settings[key]);
    if (kind) {
      state.setPending({ key, kind, value: r.value, version });
      return;
    }
    void commit(key, { value: r.value, version });
  };
