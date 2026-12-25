import type { BroadcastDetail } from '@ab/shared';

export interface ReviewStepProps {
  campaign: BroadcastDetail;
  onBack: () => void;
}
