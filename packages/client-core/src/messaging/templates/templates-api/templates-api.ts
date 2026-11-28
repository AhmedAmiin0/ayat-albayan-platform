import type { Call } from '../../../core/http';
import { pathKey } from '../../../core/keys';
import { adminTemplateCalls } from '../admin-templates-api';
import { authoredTemplateCalls } from '../authored-templates-api';
import type { TemplateListMode, TemplateQueries } from './templates-api.types';

const ALL = '/messaging/templates';

/** Every template query sits under this key: one invalidation refreshes lists and pickers. */
export const TEMPLATES_KEY = pathKey(ALL);

const LIST_KEYS: Record<TemplateListMode, string[]> = {
  admin: TEMPLATES_KEY,
  author: pathKey(`${ALL}/authored`),
};

export function templateQueries(call: Call): TemplateQueries {
  const lists = {
    admin: adminTemplateCalls(call).list,
    author: authoredTemplateCalls(call).list,
  };
  return {
    templateListQuery: (mode) => ({ queryKey: LIST_KEYS[mode], queryFn: lists[mode] }),
  };
}
