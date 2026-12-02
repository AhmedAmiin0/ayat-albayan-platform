import type { MaintenanceCover } from '@ab/client-core';

export interface MaintenanceScreenProps {
  kind: MaintenanceCover;
  checking: boolean;
  onRetry: () => void;
}
