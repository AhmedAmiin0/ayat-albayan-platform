import { settingsMetaRoutes } from '@ab/settings';
import type { Call } from '../../../core/http';
import type { SettingsMetaCalls } from './settings-meta-api.types';

/** Who last changed each stored setting, on one api client. */
export function settingsMetaCalls(call: Call): SettingsMetaCalls {
  return {
    view: () => call({ route: settingsMetaRoutes.view }),
  };
}
