import { recordingMinutes } from '@ab/client-core';
import type { PortalLessonAssets } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';

/** The chip's words when the lesson's recording is a video, else null. */
export function videoChipText(view: PortalLessonAssets): string | null {
  const video = view.recordings.find((r) => r.media === 'video');
  return video
    ? t.familyFiles.videoChip.replace('{minutes}', recordingMinutes(video.duration_seconds))
    : null;
}
