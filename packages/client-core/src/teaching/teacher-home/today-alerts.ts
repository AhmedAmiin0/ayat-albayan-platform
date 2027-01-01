import type { NotificationItem } from '@ab/shared';
import type { AnyPushKind } from '@ab/catalog';
import { isOpenLesson, type LessonView } from '@ab/schedule';
import { localDateIn } from '@ab/time';
import { reportStage, teacherCanConfirm, type ReportStage } from '../lessons';
import type { AlertKind } from './home-prefs';
import { lessonChange, type LessonChange } from './lesson-changes';

// Pure, so web and mobile list the same alerts from one clock.

const SOON_MS = 15 * 60_000;

export type TodayAlert =
  | { kind: 'soon'; key: string; lesson: LessonView; minutes: number }
  | { kind: 'confirm'; key: string; lesson: LessonView }
  | { kind: 'changed'; key: string; lesson: LessonView; change: LessonChange }
  | { kind: 'report'; key: string; lesson: LessonView; stage: Exclude<ReportStage, 'done'> }
  | { kind: 'bell'; key: string; item: NotificationItem };

export interface AlertInput {
  /** Her lessons (any window holding today); only today's in `tz` count. */
  lessons: readonly LessonView[];
  /** The bell's newest page; only unread rows from today count. */
  bell: readonly NotificationItem[];
  now: Date;
  tz: string;
  shown: Readonly<Record<AlertKind, boolean>>;
}

/**
 * Bell kinds about money or the inbox never reach this list (privacy; the bell still has them),
 * nor the lesson news the lesson alerts already say (a cancel, a move, a confirm request).
 */
const BELL_SHOWN: Readonly<Record<AnyPushKind, boolean>> = {
  new_lead: false,
  new_message: false,
  reminder_failed: false,
  lesson_needs_confirmation: false,
  report_submitted: true,
  payment_due: false,
  new_student: true,
  meeting_invite: true,
  google_sync_alert: false,
  channel_message: true,
  commission_earned: false,
  lesson_rescheduled: false,
  lesson_cancelled: false,
  course_paused: true,
  course_resumed: true,
  payment_received: false,
  // The ask and rings are the confirm alert's own news (docs/76).
  lesson_attend_ask: false,
  lesson_attend_ring: false,
  lesson_call: false,
  lesson_call_missed: false,
  inbox_mention: false,
  // An update push is for the phone, whose update cover already asks for it.
  app_update_required: false,
  // The family app's kinds never reach a teacher (they need the portal scope).
  lesson_starting: false,
  lesson_live: false,
  report_sent: false,
  lesson_request_declined: false,
  family_app_update: false,
  meeting_live: false,
};

const until = (l: LessonView, now: Date) => Date.parse(l.starts_at) - now.getTime();
const isSoon = (l: LessonView, now: Date) =>
  isOpenLesson(l.status) && until(l, now) > 0 && until(l, now) <= SOON_MS;

type Make = (l: LessonView, i: AlertInput) => TodayAlert | null;

const confirm: Make = (l, i) =>
  teacherCanConfirm(l, i.now) ? { kind: 'confirm', key: `confirm:${l.id}`, lesson: l } : null;

const LESSON_ALERTS: readonly (readonly [AlertKind, Make])[] = [
  ['soon', (l, i) => (isSoon(l, i.now) ? soon(l, i.now) : null)],
  ['confirm', confirm],
  ['changed', (l, i) => changed(l, i.lessons, i.now)],
  ['report', (l, i) => report(l, i.now)],
];

const soon = (l: LessonView, now: Date): TodayAlert => ({
  kind: 'soon',
  key: `soon:${l.id}`,
  lesson: l,
  minutes: Math.ceil(until(l, now) / 60_000),
});

function changed(l: LessonView, all: readonly LessonView[], now: Date): TodayAlert | null {
  const change = lessonChange(l, { lessons: all, now });
  return change ? { kind: 'changed', key: `changed:${l.id}`, lesson: l, change } : null;
}

const teaching = (l: LessonView, now: Date) => Date.parse(l.ends_at) > now.getTime();

/** A report still to write waits for the end of the lesson; a draft or the edit window shows. */
function report(l: LessonView, now: Date): TodayAlert | null {
  const stage = reportStage(l, now);
  const quiet = stage === null || stage === 'done' || (stage === 'write' && teaching(l, now));
  if (quiet) return null;
  return { kind: 'report', key: `report:${l.id}`, lesson: l, stage };
}

const onDay = (iso: string, i: AlertInput, day: string) => localDateIn(new Date(iso), i.tz) === day;

/** A kind this build does not know stays in the bell. */
const lifted = (n: NotificationItem): boolean => n.kind !== null && BELL_SHOWN[n.kind];

const bellAlerts = (i: AlertInput, day: string): TodayAlert[] =>
  i.bell
    .filter((n) => n.read_at === null && lifted(n) && onDay(n.created_at, i, day))
    .map((item) => ({ kind: 'bell', key: `bell:${item.id}`, item }));

/** A move inside today is mentioned once, on the new lesson. */
const movedWithinDay = (a: TodayAlert, today: readonly LessonView[]) =>
  a.kind === 'changed' && today.some((l) => l.rescheduled_from_id === a.lesson.id);

/** Today's alerts kind by kind (soon, confirm, changed, report, bell), each in start order. */
export function todayAlerts(input: AlertInput): TodayAlert[] {
  const day = localDateIn(input.now, input.tz);
  const today = [...input.lessons]
    .filter((l) => onDay(l.starts_at, input, day))
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const lessonAlerts = LESSON_ALERTS.filter(([kind]) => input.shown[kind]).flatMap(([, make]) =>
    today.map((l) => make(l, input)).filter((a): a is TodayAlert => a !== null),
  );
  const alerts = lessonAlerts.filter((a) => !movedWithinDay(a, today));
  return input.shown.bell ? [...alerts, ...bellAlerts(input, day)] : alerts;
}
