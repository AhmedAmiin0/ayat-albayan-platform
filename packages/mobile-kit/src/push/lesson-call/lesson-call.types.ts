import type { LessonCallPushData } from '@ab/schedule';

/** What the native module posts and hands its activity (modules/lesson-call: RingParams). */
export interface ShowCallParams {
  ringId: string;
  /** The room's deep link the answer opens in the app (the app builds it: CallLink). */
  url: string;
  /** The public routes the decline and answer POST the token to, with no session. */
  declineUrl: string;
  answerUrl: string;
  token: string;
  /** The heads-up's text when the full-screen permission is off. */
  title: string;
  body: string;
  channelName: string;
  callerName: string;
  ringSeconds: number;
  /** The launch props of the `LessonCall` screen, all strings (LessonCallRoot parses them). */
  props: Record<string, string>;
}

/** The app's room deep link for a ring (each app has its own scheme and route). */
export type CallLink = (ring: LessonCallPushData) => string;

/** The JS face of the Kotlin `LessonCallModule`. */
export interface NativeLessonCall {
  show(params: ShowCallParams): void;
  cancel(ringId: string): void;
  canUseFullScreenIntent(): unknown;
  openFullScreenSettings(): void;
  answer(): void;
  decline(): void;
}

/** What PUT /me/push-tokens says of the call screen (pushTokenBodySchema, docs/79 §3). */
export interface CallFacts {
  callScreen: true;
  fullScreenOk: boolean;
}
