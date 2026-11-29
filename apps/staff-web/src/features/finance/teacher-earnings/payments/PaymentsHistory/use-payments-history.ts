import type { TeacherPaymentView } from '@ab/money';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { FilterSearch, SortDir, SortSearch } from '@/lib/list/list-search';
import { paymentsQuery } from '@/features/finance/teacher-earnings/api';
import { teacherPaymentColumns } from '@/features/finance/teacher-earnings/payments/teacher-payment-columns';
import { sortFromTable, withFilterValue } from './PaymentsHistory.helpers';
import type { PaymentsHistoryProps } from './PaymentsHistory.types';

export function usePaymentsHistory({ scope }: PaymentsHistoryProps) {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortSearch>({});
  const [filters, setFilters] = useState<FilterSearch>({});
  const [receipt, setReceipt] = useState<TeacherPaymentView | null>(null);
  const [voiding, setVoiding] = useState<TeacherPaymentView | null>(null);
  const list = useQuery(paymentsQuery(scope, { page, sort, filters }));
  const columns = teacherPaymentColumns({
    admin: scope.kind === 'admin',
    onAction: (p, action) => (action === 'receipt' ? setReceipt(p) : setVoiding(p)),
  });
  const onFilter = (key: string, value: string) => {
    setFilters((f) => withFilterValue(f, key, value));
    setPage(1);
  };
  const onSort = (next: { key?: string; dir?: SortDir }) => {
    setSort(sortFromTable(next));
    setPage(1);
  };
  return {
    data: list.data,
    failed: list.isError,
    columns,
    // A filter that matches nothing keeps the table (and its filter row) on screen.
    bare: list.data?.total === 0 && Object.keys(filters).length === 0,
    sort: { key: sort.sort, dir: sort.dir, onChange: onSort },
    filters: { values: filters, onChange: onFilter },
    setPage,
    receipt,
    closeReceipt: () => setReceipt(null),
    voiding,
    closeVoid: () => setVoiding(null),
  };
}
