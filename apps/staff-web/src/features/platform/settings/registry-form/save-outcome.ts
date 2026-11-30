import { SETTING_FIELD_OF, type SettingKey } from '@ab/settings';
import { t } from '@ab/web-kit';
import type { SettingsErrors } from './settings-form';
import { invalidKeys, movedKeys } from './settings-scope';

export interface SaveOutcome {
  moved: SettingKey[];
  /** Sent keys the API wrote: neither owned by another page nor skipped as invalid. */
  written: SettingKey[];
  errors: SettingsErrors;
  /** The page hears of the save only when something was written or moved. */
  notify: boolean;
}

/** What one PATCH /settings answer means for the keys this page sent. */
export function saveOutcome(res: unknown, sent: readonly SettingKey[]): SaveOutcome {
  const moved = movedKeys(res, sent);
  const invalid = invalidKeys(res, sent);
  const written = sent.filter((k) => !moved.includes(k) && !invalid.includes(k));
  return {
    moved,
    written,
    errors: Object.fromEntries(invalid.map((k) => [SETTING_FIELD_OF[k], t.settings.invalid])),
    notify: written.length > 0 || moved.length > 0,
  };
}
