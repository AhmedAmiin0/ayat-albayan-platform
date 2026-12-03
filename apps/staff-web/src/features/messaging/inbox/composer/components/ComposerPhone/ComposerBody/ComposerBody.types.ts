import type { ThreadView } from '@ab/shared';
import type { ReactNode } from 'react';
import type { ComposerShown } from '@/features/messaging/inbox/composer/components/ComposerPhone/ComposerPhone.types';
import type { PrefillContext } from '@/features/messaging/inbox/composer/lib/template-params';

export interface ComposerBodyProps {
  shown: ComposerShown;
  thread: ThreadView;
  context: PrefillContext;
  teacher: boolean;
  file: File | null;
  /** The tools before the message box. */
  leading: ReactNode;
  onFileDone: () => void;
}
