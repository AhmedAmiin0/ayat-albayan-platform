import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import type { SortSearch } from '@/lib/list/list-search';
import type { SessionFilter } from '@ab/client-core';
import type { DataTableSort } from '@/components/data-table/DataTable';
import { sessionsQuery } from '@/features/finance/teacher-earnings/api';
import { sessionColumns } from '@/features/finance/teacher-earnings/session-columns';
import type { SessionsPanelProps } from './SessionsPanel.types';
import { sessionPick } from './session-pick';

type SortClick = Parameters<DataTableSort['onChange']>[0];

const sortOf = (next: SortClick): SortSearch =>
  next.key ? { sort: next.key, ...(next.dir ? { dir: next.dir } : {}) } : {};

const FILTERS: SessionFilter[] = ['all', 'unpaid', 'paid'];
const filterOptions = () => FILTERS.map((value) => ({ value, label: t.earnings.filter[value] }));

const filledOf = <T extends { total: number }>(data: T | undefined) =>
  data && data.total > 0 ? data : null;
const emptyTitleOf = (status: SessionFilter) =>
  status === 'all' ? t.earnings.empty : t.earnings.emptyFilter;

export function useSessionsPanel({ scope, selected, onSelected }: SessionsPanelProps) {
  const [status, setStatus] = useState<SessionFilter>('all');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortSearch>({});
  const list = useQuery(sessionsQuery(scope, { status, page, sort }));
  const rows = list.data?.items ?? [];
  const onStatus = (v: SessionFilter) => {
    setStatus(v);
    setPage(1);
  };
  const onSort = (next: SortClick) => {
    setSort(sortOf(next));
    setPage(1);
  };
  return {
    status,
    onStatus,
    filterOptions: filterOptions(),
    list,
    filled: filledOf(list.data),
    emptyTitle: emptyTitleOf(status),
    rows,
    pick: sessionPick({ selected, onSelected, rows }) ?? null,
    columns: sessionColumns(selected !== undefined),
    sort: { key: sort.sort, dir: sort.dir, onChange: onSort },
    setPage,
  };
}
