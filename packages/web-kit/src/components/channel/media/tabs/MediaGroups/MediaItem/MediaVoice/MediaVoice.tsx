import { VoiceBubble } from '@ab/web-kit/components/channel/media/VoiceBubble';
import { FromLesson } from '@ab/web-kit/components/channel/media/tabs/MediaGroups/MediaItem/FromLesson';
import type { MediaVoiceProps } from './MediaVoice.types';

/** A voice note plays here with the chat's own player (its length, waveform and seek). */
export function MediaVoice({ item }: MediaVoiceProps) {
  const file = { mime: item.mime ?? '', size: item.size_bytes ?? 0, name: item.title };
  return (
    <div className="grid gap-1 px-2 py-1.5">
      {item.url && (
        <VoiceBubble
          id={item.id}
          file={{ ...file, duration_ms: item.duration_ms, url: item.url }}
        />
      )}
      <FromLesson source={item.source} />
    </div>
  );
}
