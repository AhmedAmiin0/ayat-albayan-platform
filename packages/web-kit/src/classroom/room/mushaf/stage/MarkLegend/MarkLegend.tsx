import { MARK_KINDS } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { MARK_LOOK, SHADED_LOOK } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-look';

/** What each tint and underline means, under the page. */
export function MarkLegend() {
  const swatch = 'size-3.5 shrink-0 rounded-xs border-b-2';
  return (
    <ul
      aria-label={t.mushaf.watch.legend}
      className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-2xs text-ink-3"
    >
      {MARK_KINDS.map((kind) => (
        <li key={kind} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={cn(swatch, MARK_LOOK[kind])} />
          {t.mushaf.kinds[kind]}
        </li>
      ))}
      <li className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className={cn(swatch, 'border-transparent', SHADED_LOOK)} />
        {t.mushaf.shaded}
      </li>
    </ul>
  );
}
