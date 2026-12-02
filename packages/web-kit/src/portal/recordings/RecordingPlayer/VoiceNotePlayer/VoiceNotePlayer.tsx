import { QueryState } from '@ab/web-kit/components/ui/display/query-state';
import { AudioPlayer } from '@ab/web-kit/lesson-files/AudioPlayer';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './VoiceNotePlayer.types';
import { useVoiceNotePlayer } from './use-voice-note-player';

/** A teacher's voice note in the same player. */
export function VoiceNotePlayer({ studentId, id }: Props) {
  const { link } = useVoiceNotePlayer({ studentId, id });
  return (
    <QueryState query={link} rows={1}>
      {(d) => <AudioPlayer id={id} url={d.url} label={t.lessonFiles.kinds.voice_note} />}
    </QueryState>
  );
}
