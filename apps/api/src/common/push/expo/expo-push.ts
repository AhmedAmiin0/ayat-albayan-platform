import { wakesInbox } from '@ab/shared';
import type { AnyPushKind } from '@ab/catalog';
import { z } from 'zod';
import { ar } from '@/common/infra/i18n/server-text';
import { fill } from '@/modules/reporting/report-pdf/render/pdf-text';
import { callMessage, isCallData, kindFields } from './expo-kinds';

// Expo push API shapes and the pure parts of sending (R-MOB-01).

/** Under EXPO_API_BASE («https://exp.host»). */
export const EXPO_PUSH_PATH = '--/api/v2/push/send';
/** = apps/staff-mobile/src/push/registerPush.ts ANDROID_CHANNEL, made before permission asks. */
const ANDROID_CHANNEL = 'default';

export interface PushText {
  title: string;
  body: string;
}

/** Words of an event's own: both texts of the kind, or its body alone under the kind's title. */
interface OwnWords {
  wording?: PushText | undefined;
  body?: string | undefined;
}

/** Slots a push may leave out. */
const OPTIONAL: Record<string, string> = { reason: '' };

/** ar.json notifications.<kind> under the event's own words; a missing slot stays visible. */
export function pushText(
  kind: AnyPushKind,
  vars: Record<string, string | number>,
  { wording, body }: OwnWords = {},
): PushText {
  const t = { ...ar.notifications[kind], ...(body ? { body } : {}), ...wording };
  // An optional slot (a teacher's cancel reason): absent → nothing, never a literal «{reason}».
  const all = { ...OPTIONAL, ...vars };
  return { title: fill(t.title, all), body: fill(t.body, all) };
}

/** A data-only message (the lesson call and its cancel) has no title, body, sound or channel. */
export interface ExpoMessage {
  to: string;
  title?: string;
  body?: string;
  data: Record<string, string>;
  sound?: 'default';
  channelId?: string;
  /** FCM high priority: Android delivers it now, even in Doze (wakesInbox, urgent kinds). */
  priority?: 'high';
  /** A background wake-up too (iOS content-available; the app's task syncs its store). */
  _contentAvailable?: true;
  /** The attend and decline buttons the apps register (docs/76 §5). */
  categoryId?: string;
  /** Seconds FCM / APNs keep trying: a ring is useless once it has stopped (docs/79 §5). */
  ttl?: number;
}

/** The background wake-up fields of a message push (docs/43 §5, APK 0.6.0); none otherwise. */
const WAKE = { priority: 'high', _contentAvailable: true } as const;
const wakeFields = (data: Record<string, string>) => (wakesInbox(data.kind) ? WAKE : {});

interface ExpoBatch {
  tokens: readonly string[];
  text: PushText;
  data: Record<string, string>;
  /** The tokens whose phone created the ring channel (push_device_sessions.ring_channel). */
  ringTokens?: readonly string[];
  /** The tokens whose phone has the call screen (push_device_sessions.call_screen). */
  callTokens?: readonly string[];
}

/**
 * One message per device on the default channel: the same visible banner for every kind; a
 * message push also wakes the app's background task (data stays the kind and the phone). An
 * attendance push adds its buttons, and a ring its channel on the phones that have it; a lesson
 * call goes data-only to the phones with the call screen and loud to the rest.
 */
export function expoMessages(b: ExpoBatch): ExpoMessage[] {
  const wake = wakeFields(b.data);
  const ring = new Set(b.ringTokens ?? []);
  const silent = new Set(isCallData(b.data) ? (b.callTokens ?? []) : []);
  const visible = (to: string): ExpoMessage => ({
    to,
    ...b.text,
    data: b.data,
    sound: 'default',
    channelId: ANDROID_CHANNEL,
    ...wake,
    ...kindFields(b.data.kind, ring.has(to)),
  });
  return b.tokens.map((to) => (silent.has(to) ? callMessage(to, b.data) : visible(to)));
}

/** One Expo push ticket (response `data[i]` for message i), discriminated on `status`. */
const ticketSchema = z.discriminatedUnion('status', [
  z.looseObject({ status: z.literal('ok'), id: z.string() }),
  z.looseObject({
    status: z.literal('error'),
    message: z.string(),
    details: z.looseObject({ error: z.string().optional() }).optional(),
  }),
]);
export type ExpoTicket = z.infer<typeof ticketSchema>;

/** A push/send answer: `{ data: ExpoTicket[] }`, read as the tickets. */
export const ticketsSchema = z
  .looseObject({ data: z.array(ticketSchema) })
  .transform((b) => b.data);

interface TicketOutcome {
  ticketIds: string[];
  /** Ticket id → the token it went to: a later DeviceNotRegistered receipt names no token. */
  ticketTokens: Record<string, string>;
  /** Tokens Expo says are gone (app uninstalled): drop them from the profile. */
  deadTokens: string[];
  /** First error message when no ticket was ok; null once any device took it. */
  error: string | null;
}

/** Ticket i is message i, and message i went to tokens[i] (expoMessages; batches keep order). */
const sentTo = (t: ExpoTicket, token: string | undefined): [string, string][] =>
  t.status === 'ok' && token ? [[t.id, token]] : [];

export function readTickets(
  tokens: readonly string[],
  tickets: readonly ExpoTicket[],
): TicketOutcome {
  const ticketIds: string[] = [];
  const deadTokens: string[] = [];
  let firstError: string | null = null;
  tickets.forEach((t, i) => {
    if (t.status === 'ok') return void ticketIds.push(t.id);
    firstError ??= t.message;
    const token = tokens[i];
    if (t.details?.error === 'DeviceNotRegistered' && token) deadTokens.push(token);
  });
  const ticketTokens = Object.fromEntries(tickets.flatMap((t, i) => sentTo(t, tokens[i])));
  return { ticketIds, ticketTokens, deadTokens, error: ticketIds.length ? null : firstError };
}
