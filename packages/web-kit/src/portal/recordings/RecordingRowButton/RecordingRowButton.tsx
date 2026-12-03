import { Pill } from '@ab/web-kit/components/ui/surface/pill';
import { Heard } from './Heard';
import { PlayingMark } from './PlayingMark';
import type { Props } from './RecordingRowButton.types';
import { useRecordingRowButton } from './use-recording-row-button';

/** A grid button of spans, so it wraps. */
export function RecordingRowButton({ row, student, parts, picked, playing, marks, onPick }: Props) {
  const { media, heard, title, line } = useRecordingRowButton({ row, student, parts });
  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={onPick}
      className="ab-press grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3
        gap-y-1 rounded-md border border-rule bg-raised p-4 text-start hover:bg-sunk
        aria-pressed:border-lapis aria-pressed:bg-lapis-wash aria-pressed:ring-1
        aria-pressed:ring-inset aria-pressed:ring-lapis"
    >
      <span className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-ink">{title}</span>
        {marks && <Pill tone="neutral">{media.mark}</Pill>}
      </span>
      <span className="row-span-2 grid justify-items-end gap-1">
        {playing && <PlayingMark />}
        <Heard state={heard} heard={media.heard} />
      </span>
      <span className="text-xs text-ink-2">{line}</span>
    </button>
  );
}
