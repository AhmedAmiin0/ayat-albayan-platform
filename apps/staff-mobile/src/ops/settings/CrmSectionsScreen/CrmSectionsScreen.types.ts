import type { CrmSection } from '@ab/settings';
import type { CrmSectionsView } from '@ab/shared';

export interface CrmSectionsScreenState {
  back: () => void;
  view: CrmSectionsView | undefined;
  loading: boolean;
  /** The read failed and nothing is cached. */
  failed: boolean;
  retry: () => void;
  summary: string | undefined;
  /** settings.write and no save running. */
  canWrite: boolean;
  error: string | undefined;
  onToggle: (section: CrmSection, on: boolean) => void;
}
