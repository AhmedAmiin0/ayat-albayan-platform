import type { NumberView } from '@ab/shared';
import { NuqtaGlyph, t, cn } from '@ab/web-kit';

export function NumberHealth({ view }: { view: NumberView }) {
  const n = t.numbers;
  const ok = view.health?.ok === true;
  if (!view.health || !view.checked_at) {
    return (
      <span className="inline-flex items-center gap-1.5 text-ink-3">
        <NuqtaGlyph shape="hollow" />
        {n.chips.notChecked}
      </span>
    );
  }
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
