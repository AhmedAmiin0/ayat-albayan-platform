import type { CreateForm, FormErrors } from '@ab/client-core';

export type Identity = Pick<CreateForm, 'full_name' | 'email' | 'phone'>;

export interface IdentityFieldsProps {
  value: Identity;
  errors: FormErrors;
  onChange: (patch: Partial<Identity>) => void;
  disabled?: boolean;
  /** The create dialog keeps the browser from filling in the staff member's own details. */
  autoComplete?: 'off';
}
