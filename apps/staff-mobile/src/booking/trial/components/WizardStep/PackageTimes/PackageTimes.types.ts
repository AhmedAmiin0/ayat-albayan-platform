import type { SlotStepProps } from '@/booking/trial/components/SlotStep';
import type { TrialDraft } from '@/booking/trial/lib/draft';

export interface PackageTimesProps {
  slot: Pick<SlotStepProps, 'teacherId' | 'tz' | 'durationMin'>;
  draft: TrialDraft;
  patch: (p: Partial<TrialDraft>) => void;
  onNext: () => void;
}
