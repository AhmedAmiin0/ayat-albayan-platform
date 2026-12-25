import type { IssuedCredential } from '@ab/shared';

export interface CredentialResultProps {
  title: string;
  /** null = the admin typed the password: nothing to show. */
  credential: IssuedCredential | null;
  onClose: () => void;
}
