import { CRM_SECTIONS, type CrmSection } from '@ab/settings';
import type { CrmSectionsView } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';

export const PATH = '/admin/crm/sections';

/** GET /admin/crm/sections: every section off, Instagram and Messenger locked, unless named. */
export function aCrmSectionsView(on: readonly CrmSection[] = []): CrmSectionsView {
  return {
    sections: CRM_SECTIONS.map((section) => ({
      section,
      on: on.includes(section),
      locked: section === 'instagram' || section === 'messenger',
    })),
  };
}

export const mockApi = mockCall();
