import { useMutation } from '@tanstack/react-query';
import { filterParams, type PaymentFilters } from '@/features/finance/payments/api';
import { usePermissions } from '@/features/people/auth';
import { downloadCsv } from '@/features/reporting/exports';
import { csvRange } from './csv-range';

export function usePaymentsHead(filters: PaymentFilters) {
  const { can } = usePermissions();
  const params = { ...filterParams(filters), ...csvRange(filters) };
  return {
    canRecord: can('payments.write'),
    canExport: can('exports.read'),
    csv: useMutation({ mutationFn: () => downloadCsv({ kind: 'payments', params }) }),
  };
}
