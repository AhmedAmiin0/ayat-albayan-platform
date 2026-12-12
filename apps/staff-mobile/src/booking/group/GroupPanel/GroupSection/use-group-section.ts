import { useState } from 'react';

/** The trimmed search; empty until the first one, so nothing is fetched before it. */
export function useGroupSection() {
  const [search, setSearch] = useState('');
  return { search, setSearch };
}
