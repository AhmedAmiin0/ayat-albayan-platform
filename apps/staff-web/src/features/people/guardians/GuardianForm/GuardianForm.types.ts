import type { GuardianDetail } from '@ab/shared';

export interface GuardianFormProps {
  guardian: GuardianDetail;
  onClose: () => void;
  onDone: (notice: string) => void;
}
