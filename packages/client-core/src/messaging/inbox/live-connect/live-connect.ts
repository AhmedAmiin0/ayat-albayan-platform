import { CRM_CONTACTS_LIVE_EVENT, CRM_INBOX_LIVE_EVENT, CRM_LIVE_JOINED } from '../../templates';
import { STAND_IN_LIVE_EVENT } from '../../../teaching/lessons';
import { INBOX_LIVE_EVENT, INBOX_LIVE_TOPIC } from '../inbox-live';
import { createRejoin, isDropped } from '../../live-rejoin';
import type { InboxLive, LiveTargets } from '../live-store';

/** The slice of a SupabaseClient this uses (no dependency on supabase-js here). */
export interface LiveChannel {
  on(
    type: 'broadcast',
    filter: { event: string },
    callback: (message: { payload?: unknown }) => void,
  ): LiveChannel;
  subscribe(callback: (status: string) => void): LiveChannel;
}
export interface LiveClient {
  channel(topic: string, options: { config: { private: boolean } }): LiveChannel;
  removeChannel(channel: LiveChannel): Promise<unknown>;
  /** Every feature's channels on the shared socket (web calls' 'wa_calls:…' too). */
  getChannels(): readonly unknown[];
  realtime: { setAuth(token?: string | null): Promise<void>; disconnect(): Promise<unknown> };
}

/**
 * A leaving channel (removeChannel waits for the server's reply): realtime-js hands the same topic's
 * channel back until it is gone, and subscribe() on it does nothing. A new join waits for it.
 */
let leaving: Promise<void> = Promise.resolve();

/**
 * Leaves, then closes the socket when no other feature holds a channel on it. realtime-js 2.117 only
 * schedules that close 2 × heartbeat (50 s) after the last channel goes, keeping the socket and its
 * heartbeat alive in the background meanwhile. Settles with nothing: the module keeps no closure.
 */
async function leave(client: LiveClient, channel: LiveChannel): Promise<void> {
  try {
    await client.removeChannel(channel);
    if (client.getChannels().length === 0) await client.realtime.disconnect();
  } catch {
    // Gone either way: the next join opens a fresh socket.
  }
}

interface Listeners {
  live: InboxLive;
  targets: LiveTargets;
  /** False once the connection stopped: late events are dropped. */
  open: () => boolean;
}

/** The topic's events: a thread change feeds the store, a crm or lesson change the keys. */
function listen(channel: LiveChannel, { live, targets, open }: Listeners): void {
  for (const event of [CRM_INBOX_LIVE_EVENT, CRM_CONTACTS_LIVE_EVENT])
    channel.on('broadcast', { event }, (message) => {
      if (open()) targets.crm?.(message.payload);
    });
  channel.on('broadcast', { event: STAND_IN_LIVE_EVENT }, (message) => {
    if (open()) targets.lessons?.(message.payload);
  });
  channel.on('broadcast', { event: INBOX_LIVE_EVENT }, (message) => {
    if (open()) live.changed(message.payload);
  });
}

/** A joined (or joining) inbox channel: `stop` leaves for good, `retryNow` rejoins a dropped one. */
export interface LiveConnection {
  stop(): void;
  retryNow(): void;
}

/**
 * Joins the private topic as the signed-in user and feeds `live`; returns the connection (unmount,
 * sign-out: stop). setAuth() before every join: the join carries the session's JWT (the policy reads
 * it), not the anon key a join could otherwise go out with before supabase-js has read the session.
 * supabase-js keeps it current itself afterwards (TOKEN_REFRESHED → realtime.setAuth).
 * A drop (CHANNEL_ERROR, TIMED_OUT, CLOSED) leaves that channel and joins a fresh one with
 * backoff (messaging/live-rejoin); SUBSCRIBED again resyncs what is on screen. Statuses of a
 * channel already left are ignored. Never throws: without realtime the apps simply keep polling
 * at their old rate.
 */
export function connectInboxLive(
  client: LiveClient,
  live: InboxLive,
  targets: LiveTargets,
): LiveConnection {
  let stopped = false;
  let channel: LiveChannel | null = null;
  const unbind = live.bind(targets);
  const drop = () => {
    if (channel) leaving = leave(client, channel);
    channel = null;
  };
  const status = (s: string, from: LiveChannel) => {
    if (stopped || from !== channel) return;
    live.setLive(s === 'SUBSCRIBED');
    if (s === 'SUBSCRIBED') {
      rejoin.joined();
      live.resync();
      targets.crm?.(CRM_LIVE_JOINED);
      return;
    }
    if (!isDropped(s)) return;
    drop();
    rejoin.dropped();
  };
  const join = () => {
    if (stopped) return;
    try {
      const next = client.channel(INBOX_LIVE_TOPIC, { config: { private: true } });
      channel = next;
      listen(next, { live, targets, open: () => !stopped });
      next.subscribe((s) => status(s, next));
    } catch {
      channel = null;
      rejoin.dropped();
    }
  };
  const start = () => void leaving.then(() => client.realtime.setAuth()).then(join, join);
  const rejoin = createRejoin(start);
  start();
  return {
    stop() {
      stopped = true;
      rejoin.cancel();
      unbind();
      drop();
    },
    retryNow: () => rejoin.now(),
  };
}
