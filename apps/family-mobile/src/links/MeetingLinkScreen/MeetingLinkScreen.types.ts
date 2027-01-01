import type { MeetingLink } from '@ab/shared';

export interface MeetingLinkScreenProps {
  link: MeetingLink;
}

export interface MeetingLinkScreenView {
  /** Neither the room nor the browser opened. */
  failed: boolean;
  /** The meeting's web page, for the invalid screen's browser button. */
  pageUrl: string;
  /** Back to where the reader was, else the app's first screen for who is signed in. */
  leave: () => void;
}
