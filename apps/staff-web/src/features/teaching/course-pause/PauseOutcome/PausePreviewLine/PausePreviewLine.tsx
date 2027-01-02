import { FormAlert, t } from '@ab/web-kit';
import type { PausePreviewLineProps } from './PausePreviewLine.types';
import { usePausePreviewLine } from './use-pause-preview-line';

/** What the pause does to the lessons and the package, re-read as the dates change. */
export function PausePreviewLine(props: PausePreviewLineProps) {
  const preview = usePausePreviewLine(props);
  if (preview.refusal) return <FormAlert>{preview.refusal}</FormAlert>;
  if (preview.failed) return null;
  return (
    <div
      aria-live="polite"
      aria-busy={preview.fetching}
      className="grid gap-1 text-sm font-semibold text-ink"
    >
      <p className="text-xs text-ink-3">{t.courseCard.whatHappens}</p>
      {preview.lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}
