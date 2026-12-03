import type { RegistrationMatch } from '@ab/shared';

export interface LinkActionsProps {
  formId: string;
  picked: RegistrationMatch | null;
  linking: boolean;
  searching: boolean;
  onLink: (code: string) => void;
  onClose: () => void;
}
