import type { CrmSection } from '@ab/settings';
import type { crmSectionRoutes, CrmSectionsView } from '@ab/shared';
import type { RouteQueryOptions } from '../../core/query';

export interface CrmSectionToggle {
  section: CrmSection;
  on: boolean;
}

export interface CrmSectionCalls {
  view: () => Promise<CrmSectionsView>;
  save: (toggle: CrmSectionToggle) => Promise<CrmSectionsView>;
}

export type CrmSectionsQuery = RouteQueryOptions<(typeof crmSectionRoutes)['view']>;
