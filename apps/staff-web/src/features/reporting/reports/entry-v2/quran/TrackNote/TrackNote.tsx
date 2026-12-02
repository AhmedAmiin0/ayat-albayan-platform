import { TRACK_NOTE_MAX } from '@ab/shared';
import { controlClass, cn } from '@ab/web-kit';
import type { TrackNoteProps } from './TrackNote.types';
import { useTrackNote } from './use-track-note';

/** One optional free-text line for a Quran track, e.g. the ayah range or a remark. */
export function TrackNote(props: TrackNoteProps) {
  const { id, label, placeholder } = useTrackNote(props);
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold text-ink-2">
        {label}
      </label>
      <textarea
        id={id}
        rows={2}
        maxLength={TRACK_NOTE_MAX}
        value={props.value ?? ''}
        placeholder={placeholder}
        onChange={(e) => props.onChange(e.target.value)}
        className={cn(controlClass, 'field-sizing-content min-h-20 py-2 leading-relaxed')}
      />
    </div>
  );
}
