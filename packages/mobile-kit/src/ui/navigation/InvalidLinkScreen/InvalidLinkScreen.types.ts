import type { Palette } from '../../../theme';
import type { InvalidLinkReason } from './invalid-link.schemas';

export interface InvalidLinkScreenProps {
  /** The https link as it came, opened unchanged in the browser tab. */
  url: string;
  /** Leaves for the app's home screen. */
  onHome: () => void;
  /**
   * Why the app cannot show it; `gone` (unknown, expired, malformed) by default, `notOpened` for a
   * good link whose page did not open, `lessonNotOpened` or `meetingNotOpened` when no answer came.
   */
  reason?: InvalidLinkReason;
  /** Given, trying again in the app is the first way on, above the browser. */
  onRetry?: (() => void) | undefined;
  /** Given, a sign-out button lets the reader sign in with the account the link is for. */
  onSignOut?: () => void;
}

export interface InvalidLinkScreenView {
  color: Palette;
  body: string;
  /** Opens `url` in an in-app browser tab; a tab that fails to open is logged. */
  openInBrowser: () => void;
  /** The last press opened no browser, in words. */
  problem: string | null;
  retry: (() => void) | undefined;
  signOut: (() => void) | undefined;
}
