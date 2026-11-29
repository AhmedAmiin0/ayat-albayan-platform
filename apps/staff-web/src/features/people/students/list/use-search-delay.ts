import { useEffect } from 'react';

interface SearchDelay {
  term: string;
  initial: string;
  onSearch: (term: string) => void;
  live: boolean;
}

/** Runs the search 300 ms after the last key while `live`, once the term differs from `initial`. */
export function useSearchDelay({ term, initial, onSearch, live }: SearchDelay) {
  useEffect(() => {
    if (!live || term.trim() === initial.trim()) return;
    const timer = setTimeout(() => onSearch(term.trim()), 300);
    return () => clearTimeout(timer);
  }, [live, term, initial, onSearch]);
}
