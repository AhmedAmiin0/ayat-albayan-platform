import type { crmSectionRoutes, CrmSectionsView, CrmSectionToggle } from '@ab/shared';
import type { RouteQueryOptions } from '../../../core/query';

export interface CrmSectionCalls {
  view: () => Promise<CrmSectionsView>;
  save: (toggle: CrmSectionToggle) => Promise<CrmSectionsView>;
}

export type CrmSectionsQuery = RouteQueryOptions<(typeof crmSectionRoutes)['view']>;
