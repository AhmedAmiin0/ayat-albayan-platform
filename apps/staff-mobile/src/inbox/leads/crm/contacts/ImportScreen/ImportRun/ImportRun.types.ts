import type { CrmImport } from '@ab/shared';

export interface ImportRunProps {
  /** Re-read when contact.import_finished arrives. */
  job: CrmImport;
  onDone: () => void;
}
