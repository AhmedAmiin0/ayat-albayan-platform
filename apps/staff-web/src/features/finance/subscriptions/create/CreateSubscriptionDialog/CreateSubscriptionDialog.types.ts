import type { StudentLabel } from '@ab/shared';
import type { PricingForm } from '@/features/finance/subscriptions/create/pricing-form';

export interface CreateSubscriptionDialogProps {
  /** Preset from the student profile; otherwise the admin picks one. */
  student?: StudentLabel;
  /** The calculator's first inputs (a renewal starts from the last package); else the defaults. */
  initial?: PricingForm;
  onClose: () => void;
  onSaved: () => void;
}
