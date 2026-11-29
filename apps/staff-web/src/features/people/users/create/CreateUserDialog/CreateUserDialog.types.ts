import type { IssuedCredential } from '@ab/shared';
import type { Prefill } from '@/features/people/users/create/create-form';

export interface CreateUserDialogProps {
  onClose: () => void;
  prefill?: Prefill;
}

export interface Issued {
  credential: IssuedCredential | null;
}
