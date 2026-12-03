import type { NumberSecretName } from '@ab/shared';

export interface ClearSecretProps {
  id: string;
  name: NumberSecretName;
  label: string;
  /** The secret is saved: only then the clear button shows. */
  set: boolean;
}
