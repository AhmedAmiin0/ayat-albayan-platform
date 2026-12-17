import type { ChannelCardActions, ChannelRef } from '@ab/client-core';
import type { ReactNode } from 'react';

export interface ChannelThreadProps {
  refs: ChannelRef;
  tz: string;
  /** The student's name above the thread (the teacher's page, where nothing else names it). */
  named?: boolean;
  /** Pinned under the thread's head: the lesson bar (banner or call button). */
  bar?: ReactNode;
  /** What this viewer may do with the thread's cards; absent: no card buttons. */
  cards?: ChannelCardActions | undefined;
}
