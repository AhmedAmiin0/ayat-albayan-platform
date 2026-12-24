import type { CrmImport } from '@ab/shared';

export interface ImportRunProps {
  /** Re-read when contact.import_finished arrives and whenever the screen comes back. */
  job: CrmImport;
  rule: string;
  onDone: () => void;
  /** A failed run continues with its rows still pending. */
  onResume: () => void;
  busy: boolean;
}
