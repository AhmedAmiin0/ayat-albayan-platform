import type { Db } from '@/common/db/db.module';
import {
  expoMessages,
  readTickets,
  type ExpoMessage,
  type ExpoTicket,
  type PushText,
} from './expo-push';

/** Sends a batch to Expo and returns one ticket per message (injectable for tests). */
export type PushTransport = (messages: ExpoMessage[]) => Promise<ExpoTicket[]>;

interface ExpoDelivery {
  db: Db;
  transport: PushTransport;
  /** ring_tokens: the live tokens whose phone created the ring channel (docs/76 §5). */
  profile: { id: string; push_tokens: string[]; ring_tokens?: string[] };
  /** The push_notifications row just written for this profile. */
  rowId: string;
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
    const ringTokens = d.profile.ring_tokens;
    const messages = expoMessages({ tokens, text: d.text, data: d.data, ringTokens });
    return readTickets(tokens, await d.transport(messages));
  } catch (e) {
    const failure = e instanceof Error ? e : new Error(String(e));
    return { ticketIds: [], ticketTokens: {}, deadTokens: [], error: failure.message, failure };
  }
}

/**
 * The app half of one notification (R-MOB-01): push to the profile's devices, record the tickets
 * and the token each went to (or the failure) on the row, and drop the tokens Expo reports
 * DeviceNotRegistered (and their session bindings). No device = nothing to do. A failed call
 * rejects once recorded (PushChannels logs it).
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
    .eq('id', d.rowId);
  if (outcome.failure) throw outcome.failure;
  if (outcome.deadTokens.length === 0) return;
  // Only the dead bindings: their release trigger takes each token off the profile (array_remove).
  // d.profile.push_tokens is the live-filtered list, so writing it back would drop live tokens too.
  await d.db.from('push_device_sessions').delete().in('token', outcome.deadTokens);
}
