import { useEffect, useState } from 'react';
import { Icon, IconButton, Input, t } from '@ab/web-kit';

type StudentSearchProps = {
  initial: string;
  onSearch: (term: string) => void;
  /** Search while typing (300 ms after the last key) instead of only on Enter / the icon. */
  live?: boolean;
};

/** Name / phone / code search; the search icon is the submit button (R-STU-01). */
export function StudentSearch({ initial, onSearch, live = false }: StudentSearchProps) {
  const [term, setTerm] = useState(initial);
  const [searched, setSearched] = useState(initial);
  // «Show them» and the browser's back change the search too. A live box is ahead of its own search.
  if (searched !== initial) {
    setSearched(initial);
    if (!live) setTerm(initial);
  }
  useEffect(() => {
    if (!live || term.trim() === initial.trim()) return;
    const timer = setTimeout(() => onSearch(term.trim()), 300);
    return () => clearTimeout(timer);
  }, [live, term, initial, onSearch]);
  return (
    <form
      role="search"
      className="relative w-full sm:max-w-[340px]"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(term.trim());
      }}
    >
      <Input
        aria-label={t.common.search}
        placeholder={t.students.searchPlaceholder}
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        className="ps-10"
      />
      <IconButton type="submit" label={t.common.search} className="absolute inset-y-0 start-1 my-auto">
        <Icon name="search" />
      </IconButton>
    </form>
  );
}
