import type { CredentialMode, PasswordReset } from '@ab/shared';

/** Only a password the staff member typed travels; a generated one is made by the server. */
export const resetBody = (mode: CredentialMode, password: string): PasswordReset =>
  mode === 'set' ? { credential: mode, password } : { credential: mode };
