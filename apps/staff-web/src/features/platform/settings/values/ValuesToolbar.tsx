import { useId } from 'react';
import { SearchInput, SegmentedControl, t, type SegmentOption } from '@ab/web-kit';
import type { ValuesFilter } from './values-search';

const v = t.settingsValues;

export interface ValuesToolbarProps {
  q: string;
  filter?: ValuesFilter | undefined;
  onQ: (q: string) => void;
  onFilter: (filter: ValuesFilter | undefined) => void;
  /** The filter chips are desktop-only (docs/26b §2 «Phone»). */
  phone: boolean;
  counts: Record<ValuesFilter, number>;
}

type Segment = ValuesFilter | 'all';

const segments = (counts: Record<ValuesFilter, number>): SegmentOption<Segment>[] => [
  { value: 'all', label: v.all },
  { value: 'modified', label: v.filterModified, count: counts.modified },
  { value: 'public', label: v.filterPublic, count: counts.public },
];

/** The «all» segment and a second press of the picked filter both clear it. */
const nextFilter = (picked: Segment, current: ValuesFilter | undefined) =>
  picked === 'all' || picked === current ? undefined : picked;

export function ValuesToolbar({ q, filter, onQ, onFilter, phone, counts }: ValuesToolbarProps) {
  const id = useId();
  return (
    <div role="search" className="mb-4 flex flex-wrap items-center gap-3">
      <label htmlFor={id} className="sr-only">
        {v.searchLabel}
      </label>
      <div className="min-w-0 flex-1 sm:max-w-md">
        <SearchInput
          id={id}
          value={q}
          placeholder={v.searchPlaceholder}
          aria-describedby={`${id}-hint`}
          onChange={(e) => onQ(e.target.value)}
        />
        <span id={`${id}-hint`} className="sr-only">
          {v.searchHint}
        </span>
      </div>
      {!phone && (
        <SegmentedControl
          label={v.filters}
          options={segments(counts)}
          value={filter ?? 'all'}
          onChange={(picked) => onFilter(nextFilter(picked, filter))}
        />
      )}
    </div>
  );
}
