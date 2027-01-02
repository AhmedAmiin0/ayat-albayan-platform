import type { ChannelRef } from '../channels.types';

export interface ThreadLiveState {
  /** Joined sockets by thread; one thread may be open twice (the chat and a room's chat sheet). */
  joined: Readonly<Record<string, number>>;
}

export interface ThreadNewestState {
  /** How often each thread was asked for its newest message. */
  asked: Readonly<Record<string, number>>;
}

export interface ThreadWatch {
  ref: ChannelRef;
  /** The page's channel_id; '' joins nothing. */
  channelId: string;
  /** Joined or down: the thread's poll follows it (channelPollMs). */
  onLive: (live: boolean) => void;
}
