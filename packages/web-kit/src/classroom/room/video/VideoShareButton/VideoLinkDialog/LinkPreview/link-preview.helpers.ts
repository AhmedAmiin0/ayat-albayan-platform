import type { VideoSource } from '@ab/shared/video';

const HOST = /^https:\/\/([^/?#]+)/;

/** The site a direct link plays from, as the preview names it. */
export const hostOf = (url: string): string => HOST.exec(url)?.[1] ?? url;

/** YouTube's still for a video id (built from the parsed id only). */
export const thumbOf = (source: VideoSource): string | null =>
  source.k === 'yt' ? `https://i.ytimg.com/vi/${source.id}/mqdefault.jpg` : null;
