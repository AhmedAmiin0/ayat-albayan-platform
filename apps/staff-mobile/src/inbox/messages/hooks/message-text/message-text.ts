import { currentServerNow, sendErrorReason, viewerTz } from '@ab/client-core';
import {
  isUnavailableMessage,
  isUnsupportedMessage,
  type MessageView,
  noteText,
  type NoteWords,
  previewNote,
  reactionText,
  type ThreadLastLine,
} from '@ab/shared';
import { type ClockCycle, dayParts } from '@ab/time';
import { clockIn } from '@/core/lib/clock';
import { ApiError, t } from '@ab/mobile-kit';
import { heldLine } from '@/inbox/messages/hooks/held-line';

// The words a thread shows (R-MOB-02): media labels, template names, times, send errors.
// All Arabic comes from ar.json; times are the device's zone, Western digits.

type MediaKind = keyof typeof t.inbox.media;

/** A deleted message, the ad's welcome, an unsupported echo (marker-notes). */
const NOTES: NoteWords = {
  deleted: t.inbox.deletedMessage,
  adWelcome: t.inbox.adWelcome,
  unsupported: t.inbox.unsupportedEcho,
};

/** inbox.media.<kind> for a WhatsApp mime type. WhatsApp stickers are webp images. */
export function mediaKind(mime: string | null): MediaKind {
  if (!mime) return 'other';
  if (mime === 'image/webp') return 'sticker';
  const top = mime.split('/')[0];
  if (top === 'image' || top === 'audio' || top === 'video') return top;
  if (top === 'application' || top === 'text') return 'document';
  return 'other';
}

type LineOf = Pick<MessageView, 'body' | 'media_mime' | 'interactive_payload'> &
  Partial<Pick<MessageView, 'direction' | 'deleted'>>;

/** Meta `unsupported` asks for a resend (131060); other fileless kinds cannot be shown here. */
export function mediaLine(m: LineOf): string | null {
  const note = noteText({ ...m, direction: m.direction ?? 'inbound' }, NOTES);
  if (note) return note;
  if (m.media_mime) return t.inbox.media[mediaKind(m.media_mime)];
  if (m.body) return null;
  const reacted = reactionText(m.interactive_payload, {
    reacted: t.inbox.reacted,
    removed: t.inbox.reactionRemoved,
  });
  if (reacted) return reacted;
  if (isUnavailableMessage(m.interactive_payload)) return t.inbox.unavailable;
  return isUnsupportedMessage(m.interactive_payload) ? t.inbox.unsupported : t.inbox.media.other;
}

/** An unknown key shows as itself, never blank. */
export function templateLine(key: string): string {
  const names: Record<string, string> = t.templates.names;
  return t.inbox.templateLine.replace('{name}', names[key] ?? key);
}

/** Meta `unsupported` (131060 on a new number's first message) gets its own line. */
export function threadPreview(th: ThreadLastLine): string {
  const note = previewNote(th, NOTES);
  if (note) return th.last_direction === 'outbound' ? `${t.inbox.you} ${note}` : note;
  const media = th.last_media_mime ? t.inbox.media[mediaKind(th.last_media_mime)] : null;
  const other = th.last_unsupported ? t.inbox.previewUnsupported : t.inbox.media.other;
  const text = media
    ? [media, th.last_body].filter(Boolean).join(': ')
    : (th.last_body ?? (th.last_template_key ? templateLine(th.last_template_key) : other));
  return th.last_direction === 'outbound' ? `${t.inbox.you} ${text}` : text;
}

/**
 * The thread's zone: the viewer's (docs/34 §2: the profile's tz, else the phone's), like the
 * chat's header and lesson cards, so bubbles, day chips and list times never sit an hour apart.
 */
export function viewerZone(): string {
  return viewerTz();
}

interface StampOptions {
  now?: Date;
  tz?: string;
  /** 12 or 24 hour clock. */
  cycle: ClockCycle;
}

/** Uses the viewer's zone unless `tz` is given. */
export function stamp(
  iso: string,
  { now = currentServerNow(), tz = viewerZone(), cycle }: StampOptions,
): string {
  const at = new Date(iso);
  const time = clockIn(at, tz, cycle);
  const { day, month, year } = dayParts(at, tz);
  const today = dayParts(now, tz);
  if (day === today.day && month === today.month && year === today.year) return time;
  return `${day}/${month} ${time}`;
}

/** The viewer's zone unless `tz` is given; the day sits in the separator above. */
export function clock(iso: string, cycle: ClockCycle, tz = viewerZone()): string {
  return clockIn(new Date(iso), tz, cycle);
}

type QueuedRow = Pick<MessageView, 'status' | 'scheduled_for' | 'error_code'>;

export function queuedLine(m: QueuedRow, options: StampOptions) {
  const held = heldLine(m);
  if (held) return held;
  const now = options.now ?? currentServerNow();
  if (m.status !== 'queued' || !m.scheduled_for || Date.parse(m.scheduled_for) <= now.getTime()) {
    return null;
  }
  return t.messages.queuedFor.replace('{time}', stamp(m.scheduled_for, options));
}

/** Every delivery time Meta reported on ours, as the web's deliveryTitle. */
export function deliveryTimes(m: MessageView, options: StampOptions): string {
  if (m.direction !== 'outbound') return '';
  const steps: [string, string | null][] = [
    [t.messages.sentAt, m.sent_at],
    [t.messages.deliveredAt, m.delivered_at],
    [t.messages.readAt, m.read_at],
  ];
  return steps
    .flatMap(([text, iso]) => (iso ? [text.replace('{time}', stamp(iso, options))] : []))
    .join(' · ');
}

/** Maps Meta's code (messages.errors), else an unknown line carrying the code. */
export function errorLine(m: Pick<MessageView, 'error_code'>): string {
  return t.messages.errorLine.replace('{reason}', sendErrorReason(m.error_code, t.messages.errors));
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export function sendError(error: unknown): string {
  const code = error instanceof ApiError && isRecord(error.body) ? error.body.code : undefined;
  const errors: Record<string, string> = { ...t.inbox.correction.errors, ...t.inbox.error };
  return (typeof code === 'string' ? errors[code] : undefined) ?? t.inbox.error.send_failed;
}
