import type { BookingWizardProps } from '@/features/teaching/booking/BookingWizard/BookingWizard.types';

export interface BackButtonProps {
  first: boolean;
  exit: BookingWizardProps['exit'];
  onBack: () => void;
}
