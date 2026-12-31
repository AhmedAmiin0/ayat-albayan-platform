export interface ThreadLiveState {
  /** Joined sockets by thread; one thread may be open twice (the chat and a room's chat sheet). */
  joined: Readonly<Record<string, number>>;
}
