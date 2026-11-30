import type { useRegistrationCheckDialog } from '@/features/sales/sales/registration/RegistrationCheckDialog/use-registration-check-dialog';

type CheckView = ReturnType<typeof useRegistrationCheckDialog>;

export interface CheckResultProps {
  asked: CheckView['asked'];
  failure: CheckView['failure'];
  data: CheckView['answer']['data'];
}
