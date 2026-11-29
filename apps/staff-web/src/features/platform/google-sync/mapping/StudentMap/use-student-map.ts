import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useDebounced } from '@/features/finance/pricing';
import { googleStudentsQuery } from '@/features/platform/google-sync/google-api';
import { pageOf } from './student-pages';

/** Search is debounced and server side; a new search starts on the first page. */
export function useStudentMap() {
  const [text, setText] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounced(text.trim(), 300);
  const list = useQuery({ ...googleStudentsQuery(q), placeholderData: keepPreviousData });
  const all = list.data ?? [];
  return {
    text,
    list,
    total: all.length,
    current: pageOf(all, page),
    setPage,
    onText: (next: string) => {
      setText(next);
      setPage(1);
    },
  };
}
