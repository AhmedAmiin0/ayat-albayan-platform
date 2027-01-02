/** Lit pixels of a frame: the whole frame and the app area without the system bars. */
export interface LitShare {
  whole: number;
  app: number;
}

/** One window of a package in `dumpsys window windows`. */
export interface WindowFlag {
  window: string;
  secure: boolean;
}

/** The two phone apps under test. */
export type DeviceApp = 'staff' | 'family';

/** A lead's chat seeded for the inbox screens. */
export interface SeededChat {
  phone: string;
  name: string;
}

/** A family of the device run: the child signs in with its AB- code and password. */
export interface DeviceFamily {
  phone: string;
  first: { id: string; code: string; name: string };
  second: { id: string; name: string };
  lessonId: string;
  password: string;
}

/** One capture check: what screencap saw and the app's windows. */
export interface CaptureResult {
  lit: LitShare;
  windows: WindowFlag[];
}

/** One step of a phone run: a Maestro flow with its values, or an adb action in between. */
export type Step = readonly [string, Record<string, string>] | (() => void);

/** The page area's share of the window under each look of the phone. */
export interface PageShares {
  normal: number;
  small: number;
  font: number;
  /** Flows that could not bring the page back after a change of screen or font. */
  failed: string[];
}

/** What Android says about a running screen share while the person is in another app. */
export interface ShareVoice {
  shareService: boolean;
  microphone: boolean;
  /** Recordings Android silenced. */
  silenced: string[];
}

/** A running internal meeting, and the two links a student invited to it could tap. */
export interface InvitedMeeting {
  id: string;
  link: string;
  /** The same link with its token cut short, as a badly copied one. */
  brokenLink: string;
}

/** A link and a text that only the screen it opens shows. */
export interface ScreenLink {
  url: string;
  text: string;
}

/** An app signed in, with two links whose screens cannot be taken for each other. */
export interface LinkScene {
  app: DeviceApp;
  signIn: Step[];
  /** A text of the app's home. */
  home: string;
  /** A link that opens its own screen. */
  link: ScreenLink;
  /** An earlier link, which the app cannot open and says so. */
  earlier: ScreenLink;
}
