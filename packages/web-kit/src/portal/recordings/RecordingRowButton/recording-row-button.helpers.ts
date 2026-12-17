import type { PortalRecording } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MediaWords } from './RecordingRowButton.types';

export const MEDIA: Record<PortalRecording['media'], MediaWords> = {
  audio: { mark: t.familyFiles.audioMark, heard: t.lessonFiles.heard },
  video: { mark: t.familyFiles.videoMark, heard: t.familyFiles.watched },
};
