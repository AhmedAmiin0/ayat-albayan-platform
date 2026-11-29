import type { BookingWizardProps } from '@/features/teaching/booking/BookingWizard/BookingWizard.types';
import type { StepKey } from '@/features/teaching/booking/draft/draft';

export interface WizardFooterProps {
  index: number;
  step: StepKey;
  ready: boolean;
  exit: BookingWizardProps['exit'];
  go: (to: number) => void;
}
