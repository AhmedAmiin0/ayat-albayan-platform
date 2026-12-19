import type { CrmSectionsView } from '@ab/shared';
import type { CrmSectionsActions } from '@/features/platform/settings/pages/CrmSectionsPage/CrmSectionsPage.types';

export interface CrmSectionsTableProps {
  view: CrmSectionsView;
  actions: CrmSectionsActions;
}
