import type { MetaAppSecretName } from '@ab/shared';

export interface ClearSecretDialogProps {
  appId: string;
  name: MetaAppSecretName;
  onClose: () => void;
}
