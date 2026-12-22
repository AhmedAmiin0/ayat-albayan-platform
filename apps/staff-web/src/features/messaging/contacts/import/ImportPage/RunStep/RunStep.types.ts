import type { CrmImport } from '@ab/shared';

export interface RunStepProps {
  imp: CrmImport;
  /** Runs a failed import again from the rows still pending. */
  onResume: () => void;
  busy: boolean;
  /** Why the last start or resume failed, in words. */
  error: string | null;
}
