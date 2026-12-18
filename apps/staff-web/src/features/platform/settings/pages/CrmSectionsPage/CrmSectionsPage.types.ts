import type { CrmSection } from '@ab/settings';

export interface CrmSectionsActions {
  /** settings.write: without it every switch is shown disabled. */
  canWrite: boolean;
  /** The section whose save is in flight, if any. */
  saving: CrmSection | null;
  onToggle: (section: CrmSection, on: boolean) => void;
}
