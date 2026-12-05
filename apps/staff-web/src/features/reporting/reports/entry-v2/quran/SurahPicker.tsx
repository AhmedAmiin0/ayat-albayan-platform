import { fillSlots } from '@ab/client-core';
import type { SurahRange } from '@ab/shared';
import { Button, SearchInput, Dialog, t } from '@ab/web-kit';
import { PickedRange } from './PickedRange';
import { RecentSurahs } from './RecentSurahs';
import type { PickTarget } from './picker-state';
import { SurahList } from './SurahList';
import { useSurahPicker } from './use-surah-picker';

export interface SurahPickerProps {
  title: string;
  target: PickTarget;
  /** The student's recent surahs (memory.recent_surahs). */
  recent: readonly number[];
  /** How many surah parts the pick may fill; more ticked ones are not added. */
  room: number;
  onDone: (ranges: SurahRange[]) => void;
  onClose: () => void;
}

export function SurahPicker({ title, target, recent, room, onDone, onClose }: SurahPickerProps) {
  const p = t.reports.v2.picker;
  const { query, setQuery, range, picked, after, pick, narrow, ranges, fits } = useSurahPicker({
    target,
    room,
  });
  const several = picked.length > 1;
  const actions = (
    <>
      <Button type="button" variant="ghost" onClick={onClose}>
        {p.cancel}
      </Button>
      <Button type="button" disabled={picked.length === 0} onClick={() => onDone(ranges())}>
        {p.done}
      </Button>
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
        <RecentSurahs recent={recent} picked={picked} onPick={pick} />
        <p className="text-xs text-ink-2">{p.multiHint}</p>
        <SurahList query={query} selected={picked} onPick={pick} />
        {several && (
          <p role="status" className="text-sm text-ink-2">
            {fillSlots(p.selectedCount, { n: picked.length })}
          </p>
        )}
        {fits !== null && (
          <p role="status" className="text-sm text-ink-2">
            {fillSlots(p.overCap, { left: fits })}
          </p>
        )}
        {range && !several && <PickedRange range={range} after={after} onNarrow={narrow} />}
      </div>
    </Dialog>
  );
}
