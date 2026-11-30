import type { PricingForm } from '@/features/finance/subscriptions/create/pricing-form';
import type { PickedStudent } from '@/features/finance/subscriptions/create/StudentPicker';

export interface CreateSubscriptionDialogProps {
  /** Preset from the student profile; otherwise the admin picks one. */
  student?: PickedStudent;
  /** The calculator's first inputs (a renewal starts from the last package); else the defaults. */
  initial?: PricingForm;
  onClose: () => void;
  onSaved: () => void;
}
