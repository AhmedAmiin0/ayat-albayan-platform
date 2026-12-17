import { VideoPlayer } from '@ab/web-kit/lesson-files/VideoPlayer';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './VideoRecording.types';

export function VideoRecording({ id, url, code }: Props) {
  return <VideoPlayer id={id} url={url} label={t.lessonFiles.recording} watermark={code} />;
}
