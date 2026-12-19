import type { Locale } from '@ab/core';
import type { CallScheme } from '../../../ui/call/LessonCall';
import type { LessonCallPort } from '../lesson-call.port';
import type { CallLink } from '../lesson-call.types';

/** Who sees the call: the look, language and zone the screen renders in (docs/79 §4). */
export interface CallViewer {
  scheme: CallScheme;
  locale: Locale;
  timeZone: string;
}

/** What a call push needs from the phone: the port, the app's link and the viewer. */
export interface CallDeps {
  port: LessonCallPort;
  link: CallLink;
  viewer: () => Promise<CallViewer>;
  /** The app's API url env (EXPO_PUBLIC_API_URL), read when a ring comes. */
  apiUrl: () => string;
}

export interface ShowContext {
  url: string;
  apiUrl: string;
  viewer: CallViewer;
}
