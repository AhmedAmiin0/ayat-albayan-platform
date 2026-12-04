import type { ThreadView } from '@ab/shared';
import type { ComponentProps } from 'react';
import type { OpenRow } from '@/inbox/threads-list/OpenRow';
import type { useSavedReplyDraft } from '@/inbox/saved-replies/hooks/use-saved-reply';

export interface OpenPanelProps {
  replies: ReturnType<typeof useSavedReplyDraft>;
  contact: { thread: ThreadView | null; student?: string | null | undefined };
  row: ComponentProps<typeof OpenRow>;
}
