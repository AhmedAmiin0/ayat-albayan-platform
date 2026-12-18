import type { VideoPlayerPort } from '@ab/client-core/video';

/** What a page message means to the room; a time tick only moves the clock. */
export type YouTubeHeard =
  | { kind: 'ready' }
  | { kind: 'play'; pos: number }
  | { kind: 'pause'; pos: number }
  | { kind: 'failed' };

export interface YouTubeBridge {
  port: VideoPlayerPort;
  /** One message the page posted (untrusted text, parsed). */
  hear: (data: string) => YouTubeHeard | null;
}
