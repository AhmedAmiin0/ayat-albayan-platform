import type { ChannelMessageView, ChannelPage } from '@ab/shared';
import type { MenuOffers } from '@ab/client-core';
import type { ChannelCardActions, ChannelRef } from '@ab/client-core';
import type { useChannel } from '../../channel-api';

/** Where the thread is mounted: a screen of its own, or a sheet over another one. */
export type ThreadFrame = 'screen' | 'sheet';

export interface ThreadBodyProps {
  refs: ChannelRef;
  cards?: ChannelCardActions | undefined;
  query: ReturnType<typeof useChannel>;
  mode: 'write' | 'read';
  /** The newest page (read-only: why). */
  first: ChannelPage | undefined;
  /** In a sheet (the lesson room): its frame starts at the window's top, not under the inset. */
  frame?: ThreadFrame;
}

export type Held = { message: ChannelMessageView; offers: MenuOffers } | null;
