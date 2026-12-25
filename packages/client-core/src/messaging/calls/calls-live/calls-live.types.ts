export interface CallsLive {
  /** The wa_calls realtime channel is SUBSCRIBED: its events re-read the calls, the polls slow. */
  subscribed: boolean;
  setSubscribed: (subscribed: boolean) => void;
}
