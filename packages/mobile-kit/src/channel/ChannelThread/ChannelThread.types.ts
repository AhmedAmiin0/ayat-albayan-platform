import type { ChannelCardActions, ChannelRef } from '@ab/client-core';
import type { ChannelMediaPort } from '../media-port';
import type { ThreadFrame } from './ThreadBody';

export interface ChannelThreadProps {
  refs: ChannelRef;
  cards?: ChannelCardActions | undefined;
  /** The app's picker, recorder and player; absent → text only. */
  media?: ChannelMediaPort;
  /** 'sheet' in the lesson room (no top-inset keyboard offset); a screen of its own otherwise. */
  frame?: ThreadFrame;
}
