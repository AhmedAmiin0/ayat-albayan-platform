import { fillSlots } from '@ab/client-core';
import { ayahCount, juzOf, searchSurahs, surahName } from '@ab/shared';
import { t, locale, cn } from '@ab/web-kit';

export interface SurahListProps {
  query: string;
  selected: readonly number[];
  onPick: (surah: number) => void;
}

/** The surahs matching the search (number, Arabic or English name), with their ayahs and juz. */
export function SurahList({ query, selected, onPick }: SurahListProps) {
  const p = t.reports.v2.picker;
  const found = searchSurahs(query);
  if (found.length === 0) return <p className="py-3 text-sm text-ink-3">{p.noMatch}</p>;
  return (
    <ul className="grid rounded-md border border-rule">
      {found.map((n) => (
        <li key={n} className="border-b border-rule last:border-b-0">
          <button
            type="button"
            aria-pressed={selected.includes(n)}
            onClick={() => onPick(n)}
            className={cn('flex min-h-11 w-full items-center gap-3 px-3 py-2 text-start hover:bg-sunk', selected.includes(n) && 'bg-lapis-wash')}
          >
            <span className="w-7 text-xs tabular-nums text-ink-3">{n}</span>
            <span className="flex-1 text-sm font-semibold">{fillSlots(p.surahItem, { name: surahName(n, locale) })}</span>
            <span className="text-xs text-ink-3">{fillSlots(p.surahMeta, { n: ayahCount(n), juz: juzOf({ surah: n, ayah: 1 }) })}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
