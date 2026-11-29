import type { Locale } from '@ab/core';
import { type ClockCycle, RIYADH_TZ } from '@ab/time';
import { lessonWhenAt } from '../lesson/booking-confirmation';
import { quickReplyIntent } from './quick-reply';
import { lessonNotEnded, type ReplyLesson, type ReplyRights } from './reply-lesson';
import type { MessageView } from '../chat/message-view';

// The line under an inbound quick reply (R-MSG-05, R-SCH-03): what the system did, and what staff
// can do now. Pure; the web and the app fill inbox.quickReply.<key> with `when` and draw `action`
// as a secondary button (inbox.replyAction).

export type ReplyNoteKey =
  | 'confirmed'
  | 'reschedule'
  | 'rescheduleNoLesson'
  | 'rescheduled'
  | 'stop';

export interface ReplyNoteAction {
  kind: 'confirm' | 'reschedule';
  lesson: ReplyLesson;
}

export interface ReplyNote {
  /** null means the button alone (a yes whose lesson is still to confirm). */
  key: ReplyNoteKey | null;
  /** The lesson's time in the academy's (Riyadh) zone; null without one. */
  when: string | null;
  action: ReplyNoteAction | null;
}

export interface ReplyNoteContext {
  /** replyLesson: the linked lesson, else the family's next open one. */
  lesson: ReplyLesson | null;
  rights: ReplyRights;
  now: Date;
  /**
   * Staff moved this reply's lesson from its button (the app remembers it: the family lesson is
   * gone from the list).
   */
  moved?: boolean;
  /** The viewer's clock; `tz` = their zone (docs/34), the academy's when not given. */
  clock?: { locale: Locale; cycle: ClockCycle; tz?: string };
}

type NoteInput = Pick<MessageView, 'direction' | 'body' | 'guardian_id' | 'lead_id'>;

const DEFAULT_CLOCK = { locale: 'ar', cycle: '24' } as const;

function whenOf({ lesson, clock = DEFAULT_CLOCK }: ReplyNoteContext): string | null {
  if (!lesson) return null;
  return lessonWhenAt(new Date(lesson.starts_at), { ...clock, tz: clock.tz ?? RIYADH_TZ });
}

const OPEN_STATUSES: ReadonlySet<ReplyLesson['status']> = new Set([null, 'scheduled', 'confirmed']);

const wasMoved = (ctx: ReplyNoteContext): boolean =>
  ctx.moved === true || ctx.lesson?.status === 'rescheduled';

function movableLesson({ lesson, rights, now }: ReplyNoteContext): ReplyLesson | null {
  if (!lesson) return null;
  const movable = OPEN_STATUSES.has(lesson.status) && rights.reschedule;
  return movable && lessonNotEnded(lesson, now) ? lesson : null;
}

function rescheduleNote(ctx: ReplyNoteContext, when: string | null): ReplyNote {
  if (wasMoved(ctx)) return { key: 'rescheduled', when: null, action: null };
  const lesson = movableLesson(ctx);
  if (lesson) return { key: 'reschedule', when, action: { kind: 'reschedule', lesson } };
  return { key: 'rescheduleNoLesson', when: null, action: null };
}

function confirmableLesson({ lesson, rights, now }: ReplyNoteContext): ReplyLesson | null {
  if (lesson?.status !== 'scheduled') return null;
  return rights.confirm && lessonNotEnded(lesson, now) ? lesson : null;
}

function confirmNote(ctx: ReplyNoteContext, when: string | null): ReplyNote | null {
  if (ctx.lesson?.status === 'confirmed') return { key: 'confirmed', when, action: null };
  const lesson = confirmableLesson(ctx);
  return lesson ? { key: null, when, action: { kind: 'confirm', lesson } } : null;
}

const inboundBody = (m: NoteInput): string | null =>
  m.direction === 'inbound' && m.body ? m.body : null;

const stopNote = (m: NoteInput): ReplyNote | null =>
  m.guardian_id || m.lead_id ? { key: 'stop', when: null, action: null } : null;

/** A reschedule ask offers a move, a yes offers confirm, if the viewer may; else null. */
export function replyNote(m: NoteInput, ctx: ReplyNoteContext): ReplyNote | null {
  const body = inboundBody(m);
  if (body === null) return null;
  const intent = quickReplyIntent(body);
  if (intent === 'stop') return stopNote(m);
  if (!m.guardian_id) return null;
  const when = whenOf(ctx);
  if (intent === 'reschedule') return rescheduleNote(ctx, when);
  return intent === 'confirm' ? confirmNote(ctx, when) : null;
}
