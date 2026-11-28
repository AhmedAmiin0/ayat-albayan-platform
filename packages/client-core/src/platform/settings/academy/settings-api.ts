import { settingsRoutes } from '@ab/settings';
import { type Call } from '../../../core/http';
import type { SettingsCalls } from './settings-api.types';

/** The academy settings (admin), on one api client; a write changes only the fields sent. */
export function settingsCalls(call: Call): SettingsCalls {
  return {
    view: () => call({ route: settingsRoutes.view }),
    update: (body) => call({ route: settingsRoutes.update, body }),
  };
}
