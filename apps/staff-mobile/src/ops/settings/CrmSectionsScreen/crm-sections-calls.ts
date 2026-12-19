import { crmSectionCalls, crmSectionsQuery as sectionsQuery } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

// GET needs settings.read, PUT settings.write; the API checks both.
export const crmSections = crmSectionCalls(call);

export const crmSectionsQuery = sectionsQuery(call);
