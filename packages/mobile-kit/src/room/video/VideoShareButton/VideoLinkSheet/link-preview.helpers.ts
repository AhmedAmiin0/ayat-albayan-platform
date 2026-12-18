import type { VideoSource } from '@ab/shared/video';
import { t } from '../../../../lib/i18n/i18n';

const V = t.classroom.video;
const HOST = /^https:\/\/([^/?#]+)/;

/** What the pasted link will play, in words: YouTube, or the site of a direct video. */
export function linkPreview(source: VideoSource | null): string | null {
  if (!source) return null;
  if (source.k === 'yt') return V.previewYoutube;
  return V.previewDirect.replace('{host}', HOST.exec(source.u)?.[1] ?? source.u);
}
