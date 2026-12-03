import type { ReactNode } from 'react';
import type { ChannelRef } from '@ab/client-core';
import type { ChannelMediaPort } from '../media-port';

export interface ChannelScreenProps {
  refs: ChannelRef;
  /** The app's own name for the chat, before the student's; absent → the student's name. */
  title?: string;
  /** The app's picker, recorder and player; absent → text only. */
  media?: ChannelMediaPort;
  banner?: ReactNode;
  trailing?: ReactNode;
}
