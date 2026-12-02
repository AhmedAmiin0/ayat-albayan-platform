import type { LineCheckView } from '@ab/shared';
import type { WaLine } from '@ab/catalog';
import { StatusChip } from '@ab/web-kit';
import { useLineStatus } from './use-line-status';

/** An unconfigured notifications line is a problem; an unconfigured chat line is not. */
export function LineStatus({ line, view }: { line: WaLine; view: LineCheckView }) {
  const { s, required, checkedAt } = useLineStatus(line, view);
  return (
    <>
      {view.configured ? (
        <StatusChip size="sm" tone="ok" glyph="fill" label={s.configured} />
      ) : (
        <StatusChip
          size="sm"
          tone={required ? 'act' : 'neutral'}
          glyph={required ? 'struck' : 'hollow'}
          label={s.notConfigured}
        />
      )}
      <span className="ms-auto text-2xs text-ink-3">{checkedAt}</span>
    </>
  );
}
