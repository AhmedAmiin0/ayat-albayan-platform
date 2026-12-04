import type { SettingKey } from '@ab/settings';
import { ApiError, t } from '@ab/mobile-kit';
import { useSaveValue } from './use-save-value';

interface ValueSendOptions {
  valueKey: SettingKey;
  /** The server wrote the save. */
  done: () => void;
  /** The server did not write it (a moved or invalid key): the sheet goes back with a notice. */
  back: (notice: string) => void;
  failed: (notice: string) => void;
}

const errorNotice = (e: unknown) =>
  e instanceof ApiError && e.status === 400 ? t.settings.invalid : t.mobileValues.saveFailed;

/** One key's save from the value sheet, and the notice each answer leaves. */
export function useValueSend({ valueKey, done, back, failed }: ValueSendOptions) {
  const save = useSaveValue();
  const send = (value: unknown) =>
    save.mutate(
      { key: valueKey, value },
      {
        onSuccess: ({ outcome }) => {
          if (outcome === 'saved') {
            done();
            return;
          }
          back(outcome === 'moved' ? t.mobileValues.owned : t.settings.invalid);
        },
        onError: (e) => failed(errorNotice(e)),
      },
    );
  return { send, saving: save.isPending };
}
