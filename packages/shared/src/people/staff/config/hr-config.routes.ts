import { defineRoute } from '@ab/core';
import {
  hrPartParamsSchema,
  hrPartSaveSchema,
  hrSettingsViewSchema,
  hrValuesPatchSchema,
} from './hr-config.schemas';

/** docs/81-hr.md §1, §2: open while the module is off, so an admin can turn it on. */
export const hrConfigRoutes = {
  view: defineRoute({
    method: 'GET',
    path: '/hr/settings',
    response: hrSettingsViewSchema,
    permissions: ['settings.read'],
    tags: ['hr'],
  }),
  /**
   * Turning a part on: 409 hr_part_not_built when there is no such part yet, 409 hr_part_needs
   * while the one it is built on is off.
   */
  setPart: defineRoute({
    method: 'PUT',
    path: '/hr/settings/parts/:part',
    params: hrPartParamsSchema,
    body: hrPartSaveSchema,
    response: hrSettingsViewSchema,
    permissions: ['settings.write'],
    tags: ['hr'],
  }),
  saveValues: defineRoute({
    method: 'PATCH',
    path: '/hr/settings',
    body: hrValuesPatchSchema,
    response: hrSettingsViewSchema,
    permissions: ['settings.write'],
    tags: ['hr'],
  }),
};
