import type { ThreadView } from '@ab/shared';
import type { ReactNode } from 'react';
import type { PrefillContext } from '@/features/messaging/inbox/composer/lib/template-params';

export interface ReplyComposerProps {
  thread: ThreadView;
  context: PrefillContext;
  /** The template toggle and the paperclip; the replies button follows them. */
  leading: ReactNode;
}
