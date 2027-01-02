import { type AlertTarget, roomHeld, showNewest } from '@ab/client-core';
import { router } from 'expo-router';
import { backToRunningRoom } from '@ab/mobile-kit/room';
import { markReportSeen } from '@/portal';
import { openMeeting, roomChatHref, roomsInAppNow } from '@/room';
import { childHref } from './child-href';
import { liveHref } from './live-href';

// The family app's pushed screens (outside the tabs group: no tab bar under them, rn-screens#4132).

const enc = encodeURIComponent;

const packageHref = (studentId: string) => `/package/${enc(studentId)}` as const;
/** A child's chat with the teacher (family_chat_enabled, docs/50 §6). */
export const chatHref = (studentId: string) => `/chat/${enc(studentId)}` as const;
export const ALERTS_HREF = '/alerts';
export const PROFILE_HREF = '/profile';
/** Forced for a guardian with no pick yet, pushed from the account screen to switch. */
export const PICK_HREF = '/pick-child';

interface ReportLink {
  studentId: string;
  reportId: string;
  /** A recording staff made visible to the student, else null. */
  recordingId?: string | null;
}

export function reportHref({ studentId, reportId, recordingId }: ReportLink): string {
  const query = new URLSearchParams({
    student: studentId,
    ...(recordingId && { rec: recordingId }),
  });
  return `/report/${enc(reportId)}?${query.toString()}`;
}

/** Opens a report and marks it opened on this phone so the new mark goes at once. */
export function openReport(link: ReportLink): void {
  markReportSeen(link.reportId);
  router.push(reportHref(link));
}

type Of<K extends AlertTarget['screen']> = Extract<AlertTarget, { screen: K }>;

/** A lesson's way in is being read for a tap: one at a time, or each would push a screen. */
let opening = false;

/**
 * A lesson-started push or bell row goes where the lesson is held (liveHref). In a lesson already,
 * or entered while that was read, it returns to that room: never a second one.
 */
function openLive(t: Of<'live'>): void {
  if (opening || backToRunningRoom()) return;
  opening = true;
  void liveHref(t)
    .then((href) => {
      if (!backToRunningRoom()) router.push(href);
    })
    .catch(() => undefined)
    .finally(() => {
      opening = false;
    });
}

const openMeetingAlert = ({ studentId, meetingId }: Of<'meeting'>): void =>
  void roomsInAppNow()
    .then((inApp) => openMeeting({ studentId, meetingId, inApp }))
    .catch(() => undefined);

/** Over a room its own chat sheet: a page would cover the running lesson, and covers show on it. */
const chatIn = (studentId: string): string =>
  roomHeld.getState().held ? roomChatHref(studentId) : chatHref(studentId);

/** A push would lay a second copy over the chat in front; that one goes to its newest message. */
function openChat({ studentId }: Of<'chat'>): void {
  showNewest({ audience: 'portal', studentId });
  router.navigate(chatIn(studentId));
}

type Openers = { [K in AlertTarget['screen']]: (t: Of<K>) => void };

const OPEN: Openers = {
  report: (t) => openReport(t),
  child: (t) => router.push(childHref(t.studentId)),
  package: (t) => router.push(packageHref(t.studentId)),
  chat: (t) => openChat(t),
  live: (t) => openLive(t),
  meeting: (t) => openMeetingAlert(t),
  schedule: () => router.navigate('/schedule'),
};

/** A bell row's target (@ab/client-core alertTarget). */
export function openAlert(target: AlertTarget): void {
  // TypeScript cannot pair a union member with its own key's opener; the map above is checked.
  const open = OPEN[target.screen] as (t: AlertTarget) => void;
  open(target);
}
