import { AudioPlayer } from '@ab/web-kit/lesson-files/AudioPlayer';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './AudioRecording.types';

export function AudioRecording({ id, url }: Props) {
  return <AudioPlayer id={id} url={url} label={t.lessonFiles.recording} />;
}
