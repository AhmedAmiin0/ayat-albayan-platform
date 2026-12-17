import { Button, SectionHeader, StatusChip, cn } from '@ab/web-kit';
import { publishedLine, versionText } from '@/features/finance/price-versions/version-text';
import type { VersionListProps } from './VersionList.types';
import { useVersionList } from './use-version-list';

/** Read-only: a published version is only shown, never edited or deleted. */
export function VersionList({ versions, shownId, onPick }: VersionListProps) {
  const { w, headingId } = useVersionList();
  return (
    <section aria-labelledby={headingId} className="grid content-start gap-2">
      <SectionHeader id={headingId} title={w.listTitle} />
      <ul aria-labelledby={headingId} className="grid">
        {versions.map((v, i) => (
          <li
            key={v.id}
            aria-current={v.id === shownId || undefined}
            className={cn(
              'grid gap-1 border-b border-rule px-2 py-3',
              v.id === shownId && 'bg-sunk',
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-ink">{versionText(w.version, v.version)}</h3>
              {i === 0 && <StatusChip tone="ok" glyph="fill" size="sm" label={w.current} />}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="ms-auto"
                aria-pressed={v.id === shownId}
                aria-label={versionText(w.show, v.version)}
                onClick={() => onPick(v.id)}
              >
                {w.showShort}
              </Button>
            </div>
            <p className="text-xs text-ink-3 tabular-nums">{publishedLine(v)}</p>
            <p className="text-sm text-pretty text-ink-2">{v.note ?? w.noNote}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
