import type { MaintenanceCover } from '@ab/client-core';

export interface MaintenanceScreenProps {
  kind: MaintenanceCover;
  checking: boolean;
  onRetry: () => void;
  /** Noto Sans Arabic is registered (until then the system font: iOS errors on unknown ones). */
  fontsLoaded: boolean;
}
