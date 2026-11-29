import type { ChannelRef } from '../channel-api';
import type { ChannelMediaPort } from '../media-port';
import type { ThreadFrame } from '../ThreadBody';

export interface ChannelThreadProps {
  refs: ChannelRef;
  /** The app's picker, recorder and player; absent → text only. */
  media?: ChannelMediaPort;
  /** 'sheet' in the lesson room (no top-inset keyboard offset); a screen of its own otherwise. */
  frame?: ThreadFrame;
}
