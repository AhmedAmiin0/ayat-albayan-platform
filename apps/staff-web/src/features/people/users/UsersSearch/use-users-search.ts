import { useState } from 'react';
import { useSearchDelay } from '@/features/people/students';
import type { UsersSearchProps } from './UsersSearch.types';

export function useUsersSearch({ initial, onSearch }: UsersSearchProps) {
  const [term, setTerm] = useState(initial);
  useSearchDelay({ term, initial, onSearch, live: true });
  return { term, setTerm };
}
