import { Button } from '@ab/web-kit';
import type { VoiceNoteProps } from './VoiceNote.types';
import { useVoiceNote } from './use-voice-note';

/** A voice note for the lesson, recorded here: one button starts, the same one stops and saves. */
export function VoiceNote(p: VoiceNoteProps) {
  const v = useVoiceNote(p);
  if (!v.supported) return null;
  return (
    <>
      <Button type="button" variant="secondary" size="sm" disabled={p.disabled} onClick={v.toggle}>
        {v.recording ? v.words.stop : v.words.record}
      </Button>
      {v.recording && (
        <Button type="button" variant="ghost" size="sm" onClick={v.cancel}>
          {v.words.cancelRecord}
        </Button>
      )}
      {v.recording && (
        <span aria-live="off" className="text-xs text-ink-2 tabular-nums">
          {v.clock}
        </span>
      )}
      <span role="status" className="sr-only">
        {v.announce}
      </span>
      {v.denied && (
        <span role="alert" className="text-xs text-danger">
          {v.words.micDenied}
        </span>
      )}
    </>
  );
}
