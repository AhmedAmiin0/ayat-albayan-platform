import { numberTemplatesRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { NumberTemplateCalls } from './number-templates-api.types';

/** A number's template approvals, for template managers. */
export function numberTemplateCalls(call: Call): NumberTemplateCalls {
  return {
    sync: (id) => call({ route: numberTemplatesRoutes.sync, params: { id } }),
  };
}
