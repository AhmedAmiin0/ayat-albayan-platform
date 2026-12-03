import type { ReactNode } from 'react';
import type { ComposerBodyInput } from '@/features/messaging/inbox/composer/components/ComposerPhone/ComposerPhone.types';

export interface ComposerBodyProps extends ComposerBodyInput {
  /** The tools before the message box. */
  leading: ReactNode;
  onFileDone: () => void;
}
