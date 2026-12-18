import type { VideoSource } from '@ab/shared/video';

/** YouTube's still for a video id (built from the parsed id only). */
export const thumbOf = (source: VideoSource): string | null =>
  source.k === 'yt' ? `https://i.ytimg.com/vi/${source.id}/mqdefault.jpg` : null;
