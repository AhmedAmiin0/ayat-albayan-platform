import { cn } from '@ab/web-kit';
import { ActiveFilterChips } from '@/components/table-toolbar/ActiveFilterChips';
import { FilterPanel } from '@/components/table-toolbar/FilterPanel';
import { FilterSummary } from '@/components/table-toolbar/FilterSummary';
import { FilterButton } from './FilterButton';
import type { TableToolbarProps } from './TableToolbar.types';
import { useTableToolbar } from './use-table-toolbar';

export function TableToolbar(props: TableToolbarProps) {
  const tb = useTableToolbar(props);
  if (tb.hidden) return null;
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {props.search && (
          <div className={cn('min-w-0 flex-1 sm:max-w-[340px]', tb.searchBasis)}>
            {props.search}
          </div>
        )}
        {props.fields && (
          <FilterButton
            buttonRef={tb.filterButton}
            count={tb.count}
            compact={props.compact === true}
            onOpen={tb.openPanel}
          />
        )}
        {props.end && <div className="ms-auto flex gap-2.5">{props.end}</div>}
      </div>
      {props.fields && <FilterSummary count={tb.count} resultCount={props.resultCount} />}
      <ActiveFilterChips chips={props.chips} onClearAll={tb.clear} onEmpty={tb.focusFilter} />
      {tb.panelOpen && (
        <FilterPanel
          onClose={tb.closePanel}
          onClearAll={tb.clearIfAny}
          count={tb.count}
          resultCount={props.resultCount}
        >
          <div key={tb.round} className="contents">
            {props.fields}
          </div>
        </FilterPanel>
      )}
    </>
  );
}
