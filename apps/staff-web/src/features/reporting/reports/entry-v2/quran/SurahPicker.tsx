import { fillSlots, rangeSummary } from '@ab/client-core';
import type { SurahRange } from '@ab/shared';
import { useState } from 'react';
import { Button, SearchInput, Dialog, t } from '@ab/web-kit';
import { AyahStepper } from './AyahStepper';
import { clampRange, surahStart, type PickTarget } from './picker-state';
import { RecentSurahs } from './RecentSurahs';
import { SurahList } from './SurahList';

export interface SurahPickerProps {
  title: string;
  target: PickTarget;
  /** The student's recent surahs (memory.recent_surahs). */
  recent: readonly number[];
  onDone: (range: SurahRange) => void;
  onClose: () => void;
}

export function SurahPicker({ title, target, recent, onDone, onClose }: SurahPickerProps) {
  const p = t.reports.v2.picker;
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<SurahRange | null>(target.start);
  const [after, setAfter] = useState(target.after);
  const pick = (surah: number) => {
    if (range?.surah === surah) return;
    setAfter(null);
    setRange(surahStart(range, surah));
  };
  const words = { ayahs: t.reports.v2.ayahs, summary: p.summary };
  const summary = range ? rangeSummary(range, words) : null;
  const step = (change: Parameters<typeof clampRange>[1]) =>
    range && setRange(clampRange(range, change));
  const actions = (
    <>
      <Button type="button" variant="ghost" onClick={onClose}>{p.cancel}</Button>
      <Button type="button" disabled={!range} onClick={() => range && onDone(range)}>{p.done}</Button>
    </>
  );
  return (
    <Dialog title={title} onClose={onClose} layout="center" actions={actions}>
      <div className="grid gap-3">
        <SearchInput
          aria-label={p.search}
          placeholder={p.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <RecentSurahs recent={recent} onPick={pick} />
        <SurahList query={query} selected={range?.surah ?? null} onPick={pick} />
        {range && (
          <div className="grid gap-2">
            <div className="flex flex-wrap gap-4">
              <AyahStepper label={p.from} value={range.from} onChange={(from) => step({ from })} />
              <AyahStepper label={p.to} value={range.to} onChange={(to) => step({ to })} />
            </div>
            <p role="status" className="text-sm text-ink-2">
              {summary}
              {after !== null && ` ${fillSlots(p.afterLast, { ayah: after })}`}
            </p>
          </div>
        )}
      </div>
    </Dialog>
  );
}
