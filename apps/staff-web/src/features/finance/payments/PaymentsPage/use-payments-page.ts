import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { downloadCsv } from '@/features/reporting/exports';
import { usePermissions } from '@/features/people/auth';
import {
  filterParams,
  paymentsQuery,
  type PaymentFilters,
  type PaymentView,
} from '@/features/finance/payments/api';
import { paymentColumns } from '@/features/finance/payments/payment-columns';
import type { PaymentAction } from '@/features/finance/payments/payment-menu';
import { paymentsView, type PaymentsUrlSearch } from '@/features/finance/payments/search';
import { usePaymentFilters } from '@/features/finance/payments/use-payment-filters';
import { csvRange, isBareEmpty } from './PaymentsPage.helpers';
import type { OpenPayment, PaymentsPageProps } from './PaymentsPage.types';

export function usePaymentsPage({ search, onSearch }: PaymentsPageProps) {
  const { filters, sort } = paymentsView(search);
  const list = useQuery(paymentsQuery(search.page ?? 1, filters, sort));
  const [recording, setRecording] = useState(false);
  const [open, setOpen] = useState<OpenPayment | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const csv = useMutation({
    mutationFn: () =>
      downloadCsv({ kind: 'payments', params: { ...filterParams(filters), ...csvRange(filters) } }),
  });
  const canWrite = usePermissions().can('payments.write');
  const onAction = (payment: PaymentView, action: PaymentAction) => setOpen({ payment, action });
  const reset = (patch: Partial<PaymentsUrlSearch>) => onSearch({ ...patch, page: undefined });
  const items = list.data?.items ?? [];
  const extra = usePaymentFilters({
    value: filters,
    studentName: items[0]?.student.name,
    onChange: reset,
  });
  const onSaved = () => {
    setRecording(false);
    setToast(t.payments.saved);
  };
  return {
    onSaved,
    list,
    items,
    columns: paymentColumns({ onAction, canWrite }),
    sort,
    method: search.f_method,
    extra,
    reset,
    onPage: (p: number) => onSearch({ page: p > 1 ? p : undefined }),
    onMethod: (v: string) => reset({ f_method: (v || undefined) as PaymentFilters['method'] }),
    csv,
    recording,
    setRecording,
    open,
    setOpen,
    toast,
    setToast,
    bare: isBareEmpty(list.data?.total, filters),
  };
}
