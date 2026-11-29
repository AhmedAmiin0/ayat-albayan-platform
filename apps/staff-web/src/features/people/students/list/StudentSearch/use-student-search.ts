import { useState } from 'react';
import type { StudentSearchProps } from './StudentSearch.types';
import { useSearchDelay } from '@/features/people/students/list/use-search-delay';

export function useStudentSearch({ initial, onSearch, live = false }: StudentSearchProps) {
  const [term, setTerm] = useState(initial);
  useSearchDelay({ term, initial, onSearch, live });
  const onSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    onSearch(term.trim());
  };
  return { term, setTerm, onSubmit };
}
