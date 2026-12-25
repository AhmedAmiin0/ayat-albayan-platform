import { roleRoutes } from '@ab/catalog';
import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import { hrConfigRoutes as routes } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { HrSettingsMutations, HrSettingsQuery } from './staff-config.types';

/** The module's switch, its parts and values (settings.read); it answers while all is off. */
export const hrSettingsQuery = (call: Call): HrSettingsQuery => routeQuery(call, routes.view, {});

/**
 * Both answer the whole view. The switches are public settings, and the staff rights of a role are
 * answered only while a part is on, so a flip refreshes those too.
 */
export function hrSettingsMutations(call: Call): HrSettingsMutations {
  const own = routes.view.key.all;
  return {
    setPart: {
      mutationFn: ({ part, on }) => call({ route: routes.setPart, params: { part }, body: { on } }),
      staleKeys: () => [own, PUBLIC_CONFIG_QUERY_KEY, roleRoutes.list.key.all],
    },
    saveValues: {
      mutationFn: (body) => call({ route: routes.saveValues, body }),
      staleKeys: () => [own],
    },
  };
}
