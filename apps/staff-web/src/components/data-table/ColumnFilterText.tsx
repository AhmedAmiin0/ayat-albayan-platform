import { t, SearchInput } from '@ab/web-kit';
import { useFilterDraft } from './use-filter-draft';

export { FILTER_DEBOUNCE_MS } from './use-filter-draft';

export interface ColumnFilterTextProps {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string | undefined;
  className?: string | undefined;
}

/** Debounced 300ms; our own echo never replaces the draft, and blur sends a pending draft. */
export function ColumnFilterText({
  ariaLabel,
  value,
  onChange,
  placeholder,
  className,
}: ColumnFilterTextProps) {
  const { draft, change, flush, apply } = useFilterDraft(value, onChange);
  return (
    <SearchInput
      aria-label={ariaLabel}
      placeholder={placeholder ?? t.table.searchPlaceholder}
      enterKeyHint="search"
      value={draft}
      onChange={(e) => change(e.target.value)}
      onBlur={flush}
      // Enter applies a pending draft at once (the same box on every list; no form around it).
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        apply();
      }}
      className={className}
    />
  );
}
