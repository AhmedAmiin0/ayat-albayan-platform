import { hrSettingsMutations, hrSettingsQuery } from '@ab/client-core';
import { call } from '@ab/web-kit';

/** GET /hr/settings (settings.read): it answers while every part is off. */
export const hrSettings = hrSettingsQuery(call);

export const hrSettingsWrites = hrSettingsMutations(call);
