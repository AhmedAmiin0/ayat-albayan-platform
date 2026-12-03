import type { SavedReplyScope } from '@ab/shared';

export interface OpenInput {
  /** The text after a live «/», or null when none is open (or the window is shut). */
  slash: string | null;
  text: string;
  enabled: boolean;
  /** Opened by the button rather than by «/». */
  manual: boolean;
  /** Where the dismissed «/» sits; that one stays closed. */
  dismissedAt: number | null;
}

export interface ListView {
  bySlash: boolean;
  slash: string | null;
  tab: SavedReplyScope;
  search: string;
}
