import type { WizardExit } from '@/features/teaching/booking/BookingWizard/BookingWizard.types';

export interface BackButtonProps {
  isFirst: boolean;
  exit: WizardExit | undefined;
  onBack: () => void;
}
