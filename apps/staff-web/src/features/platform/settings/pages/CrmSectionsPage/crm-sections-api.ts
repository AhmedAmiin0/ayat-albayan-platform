import { crmSectionCalls, crmSectionsQuery } from '@ab/client-core';
import { call } from '@ab/web-kit';

/** GET /admin/crm/sections (settings.read): every section, its switch and its lock. */
export const sectionsQuery = crmSectionsQuery(call);

/** PUT /admin/crm/sections/:section (settings.write). */
export const sectionCalls = crmSectionCalls(call);
