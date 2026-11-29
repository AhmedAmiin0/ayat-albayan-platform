import type { RegistrationCheckBy } from '@ab/shared';
import type { RegistrationAsk } from '@/features/sales/sales/registration/registration-check';

export interface RegistrationCheckDialogProps {
  /** The chat's number: the check runs on open. */
  phone?: string;
  onClose: () => void;
}

export type Asked = { by: RegistrationCheckBy; query: RegistrationAsk } | null;
