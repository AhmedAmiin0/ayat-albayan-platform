import type { MaintenanceCover } from '@ab/client-core';

/** What covers the app: maintenance, the API down, or a binary older than the admin's minimum. */
export type RootCover = MaintenanceCover | 'update';

export interface MaintenanceScreenProps {
  kind: RootCover;
  checking: boolean;
  /** Checks again, or opens the store page on the update cover. */
  onRetry: () => void;
  /** Noto Sans Arabic is registered (until then the system font: iOS errors on unknown ones). */
  fontsLoaded: boolean;
}
