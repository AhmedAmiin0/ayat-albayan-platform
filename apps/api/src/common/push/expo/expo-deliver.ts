import type { Db } from '@/common/db/db.module';
import {
  expoMessages,
  readTickets,
  type ExpoMessage,
  type ExpoTicket,
  type PushText,
} from './expo-push';
import { markUnregistered } from './push-unregistered.repo';

/** Sends a batch to Expo and returns one ticket per message (injectable for tests). */
export type PushTransport = (messages: ExpoMessage[]) => Promise<ExpoTicket[]>;

interface ExpoDelivery {
  db: Db;
  transport: PushTransport;
  /** ring_tokens / call_tokens: phones with the ring channel / the call screen (docs/76, 79). */
  profile: { id: string; push_tokens: string[]; ring_tokens?: string[]; call_tokens?: string[] };
  /** The push_notifications row just written for this profile. */
  row: { id: string; created_at: string };
  text: PushText;
  data: Record<string, string>;
}

type SendOutcome = ReturnType<typeof readTickets> & { failure?: Error };

/**
 * One Expo call; a failed call (HTTP, timeout, an answer we cannot read) is an outcome too: the
 * row records its message, so an app push that never left is never a silent row (sent_at and
 * error NULL).
 */
async function sendOnce(d: ExpoDelivery, tokens: readonly string[]): Promise<SendOutcome> {
  try {
    const { ring_tokens: ringTokens, call_tokens: callTokens } = d.profile;
    const batch = { tokens, text: d.text, data: d.data, ringTokens, callTokens };
    const messages = expoMessages(batch);
    return readTickets(tokens, await d.transport(messages));
  } catch (e) {
    const failure = e instanceof Error ? e : new Error(String(e));
    return { ticketIds: [], ticketTokens: {}, deadTokens: [], error: failure.message, failure };
  }
}

/**
 * The app half of one notification (R-MOB-01): push to the profile's devices, record the tickets
 * and the token each went to (or the failure) on the row, and mark the bindings of the tokens Expo
 * reports DeviceNotRegistered (no push to them until the phone shows a new device). No device =
 * nothing to do. A failed call rejects once recorded (PushChannels logs it).
 */
export async function expoDeliver(d: ExpoDelivery): Promise<void> {
  const tokens = d.profile.push_tokens;
  if (tokens.length === 0) return;
  const outcome = await sendOnce(d, tokens);
  await d.db
    .from('push_notifications')
    .update({
      ticket_ids: outcome.ticketIds,
      ticket_tokens: outcome.ticketTokens,
      error: outcome.error,
      sent_at: new Date().toISOString(),
    })
    .eq('id', d.row.id);
  if (outcome.failure) throw outcome.failure;
  if (outcome.deadTokens.length === 0) return;
  // The bindings only, never the profile's list: d.profile.push_tokens is the live-filtered list,
  // so writing it back would drop the profile's other tokens too.
  await markUnregistered(d.db, {
    profileId: d.profile.id,
    tokens: outcome.deadTokens,
    before: d.row.created_at,
  });
}
