import { useState } from 'react';

interface Search {
  text: string;
  /** A new one empties the field too, which holds its own text. */
  fieldKey: number;
  /** The address is a link's, which names the girls' filter alone. */
  isLinked: boolean;
}

/** The list's search. The tab stays mounted, so a link from another page has to clear it. */
export function useSearch(isLinked: boolean) {
  const [search, setSearch] = useState<Search>({ text: '', fieldKey: 0, isLinked });
  const emptied = { ...search, text: '', fieldKey: search.fieldKey + 1 };
  const isNews = search.isLinked !== isLinked;
  const now = isNews ? { ...(isLinked ? emptied : search), isLinked } : search;
  if (isNews) setSearch(now);
  return {
    search: now.text,
    fieldKey: now.fieldKey,
    setSearch: (text: string) => setSearch({ ...now, text }),
    clear: () => setSearch({ ...emptied, isLinked }),
  };
}
