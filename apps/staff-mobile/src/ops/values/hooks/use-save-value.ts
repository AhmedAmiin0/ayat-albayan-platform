import { settingsCalls, settingsMetaCalls } from '@ab/client-core';
import { SETTING_FIELD_OF, type SettingKey } from '@ab/settings';
import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import { pathKey, call } from '@ab/mobile-kit';
import { z } from 'zod';

const SETTINGS = '/settings';
const META = '/config/meta';
const metaCalls = settingsMetaCalls(call);
const calls = settingsCalls(call);

type SaveOutcome = 'saved' | 'moved' | 'invalid';

interface ValueSave {
  key: SettingKey;
  value: unknown;
}

const listSchema = z.array(z.unknown()).catch([]);
const answerListsSchema = z.object({ moved: listSchema, invalid: listSchema });
const answerSchema = z.record(z.string(), z.unknown());

/**
 * PATCH /settings answers with the settings, or with `{ saved, moved }` when the server moved a key
 * to its module page: a key listed in `moved` (or found invalid, `invalid`) was not written here.
 */
export function outcomeOf(key: SettingKey, answer: unknown): SaveOutcome {
  const lists = answerListsSchema.safeParse(answer).data ?? { moved: [], invalid: [] };
  const names = (list: unknown[]) => list.includes(key) || list.includes(SETTING_FIELD_OF[key]);
  if (names(lists.moved)) return 'moved';
  return names(lists.invalid) ? 'invalid' : 'saved';
}

const SAVE_KEY = ['settings', 'value-save'] as const;

export function useSavingKeys(): SettingKey[] {
  return useMutationState({
    filters: { mutationKey: SAVE_KEY, status: 'pending' },
    select: (m) => (m.state.variables as ValueSave | undefined)?.key,
  }).filter((k): k is SettingKey => k !== undefined);
}

/** One key per save (docs/26b §2: per-row saves), never the whole form. */
export function useSaveValue() {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: SAVE_KEY,
    mutationFn: async ({ key, value }: ValueSave) => {
      const answer = await calls.update({ [SETTING_FIELD_OF[key]]: value });
      return { outcome: outcomeOf(key, answer), answer };
    },
    onSuccess: ({ answer }, { key }) => {
      // The settings object replaces the cached copy; any other answer refetches it.
      const settings = answerSchema.safeParse(answer).data;
      if (settings && Object.hasOwn(settings, key)) {
        qc.setQueryData(pathKey(SETTINGS), answer);
      } else void qc.invalidateQueries({ queryKey: pathKey(SETTINGS) });
      void qc.invalidateQueries({ queryKey: pathKey(META) });
    },
  });
}

/** The sheet omits the line when it fails or is missing. */
export function useConfigMeta() {
  return useQuery({
    queryKey: pathKey(META),
    queryFn: () => metaCalls.view(),
    retry: false,
  });
}
