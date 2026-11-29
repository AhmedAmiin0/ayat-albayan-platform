import type { NumberView } from '@ab/shared';
import { NuqtaGlyph, t, cn } from '@ab/web-kit';

const n = t.numbers;

export function NumberHealth({ view }: { view: NumberView }) {
  if (!view.health || !view.checked_at) {
    return (
      <span className="inline-flex items-center gap-1.5 text-ink-3">
        <NuqtaGlyph shape="hollow" />
        {n.chips.notChecked}
      </span>
    );
  }
  const ok = view.health.ok;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-semibold',
        ok ? 'text-ok' : 'text-danger',
      )}
    >
      <NuqtaGlyph shape={ok ? 'fill' : 'struck'} />
      {ok ? n.health.ok : n.health.failed}
    </span>
  );
}
