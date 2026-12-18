import type { VideoPlayerPort } from '@ab/client-core/video';

/** What a page message means to the room; a time tick only moves the clock. */
export type YouTubeHeard =
  | { kind: 'ready' }
  | { kind: 'play'; pos: number }
  | { kind: 'pause'; pos: number }
  | { kind: 'failed' };

export interface YouTubeBridge {
  port: VideoPlayerPort;
  /** The web view's callback ref: null once it unmounts. */
  attach: (view: PageHandle | null) => void;
  /** One message the page posted (untrusted text, parsed). */
  hear: (data: string) => YouTubeHeard | null;
}

/** The mounted web view's one member the bridge uses. */
export interface PageHandle {
  injectJavaScript: (js: string) => void;
}
