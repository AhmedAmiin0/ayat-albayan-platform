import type { CrmSectionState } from '@ab/shared';
import type { CrmSectionsActions } from '@/features/platform/settings/pages/CrmSectionsPage/CrmSectionsPage.types';

export interface SectionRowProps {
  row: CrmSectionState;
  actions: CrmSectionsActions;
}
