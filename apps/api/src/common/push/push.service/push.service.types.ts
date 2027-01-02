import type { AnyPushKind } from '@ab/catalog';
import type { Recipient } from '@/common/push/dispatch/push.audience';
import type { PushText } from '@/common/push/expo/expo-push';

export interface PushEvent {
  /** What the event is about, for the dedup key: a lead id, message id, lesson id, … */
  subject: string;
  /** Fills the {slots} of ar.json notifications.<kind>. */
  vars: Record<string, string | number>;
  /** Delivered to the app for navigation, e.g. { phone } or { lessonId }. */
  data?: Record<string, string>;
  /** Replaces notifications.<kind>.title when the generic new-message title is not enough. */
  title?: string;
  /** Replaces both texts of the kind; its {slots} are filled from vars, on the lock screen too. */
  wording?: PushText;
  /** Replaces notifications.<kind>.body; the same {slots} are filled. */
  body?: string;
  /** The bell row only: no browser or app push (the Google sync's alerts, docs/24). */
  bellOnly?: boolean;
  /** The bell row and the app push, no browser push (an app update notice: phones only). */
  appOnly?: boolean;
  /** Added to the app push's data only, never to the bell row (a lesson call's token). */
  deviceData?: Record<string, string>;
}

/** One event for the given profiles (a teacher's new student, …). */
export interface PushTarget extends PushEvent {
  kind: AnyPushKind;
  profileIds: readonly string[];
  /** For a family's owners: a stored owner who is no longer sales or admin is not told. */
  officeOnly?: boolean;
}

/** What an event says: the bell row's text and data, and what a device gets instead. */
export interface PushNotice {
  text: PushText;
  /** What the browser / app shows (lock screen): lockScreenText; the bell row keeps `text`. */
  device: PushText;
  data: Record<string, string>;
  deviceData: Record<string, string>;
}

/** One login's copy of an event. */
export interface PushDelivery extends PushNotice {
  profile: Recipient;
  target: PushTarget;
}
