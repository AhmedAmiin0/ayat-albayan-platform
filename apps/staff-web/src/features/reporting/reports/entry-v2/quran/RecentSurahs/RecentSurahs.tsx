import { surahName } from '@ab/shared';
import { Button, t, locale } from '@ab/web-kit';
import type { RecentSurahsProps } from './RecentSurahs.types';

export function RecentSurahs({ recent, picked, onPick }: RecentSurahsProps) {
  if (recent.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-ink-3">{t.reports.v2.picker.recent}</span>
      {recent.map((n) => (
        <Button
          key={n}
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onPick(n)}
          aria-pressed={picked.includes(n)}
        >
          {surahName(n, locale)}
        </Button>
      ))}
    </div>
  );
}
