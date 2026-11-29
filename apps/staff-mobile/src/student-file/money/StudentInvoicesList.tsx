import type { InvoiceView } from '@ab/schedule';
import { EmptyState, ErrorState, LazyList, t } from '@ab/mobile-kit';
import { useStudentInvoices } from './money-queries';
import { StudentInvoiceRow } from './StudentInvoiceRow';
import { ListEmptySlot } from '@/core/ui/feedback/ListEmptySlot';

const keyOf = (i: InvoiceView) => i.id;
const renderInvoice = ({ item }: { item: InvoiceView }) => (
  <StudentInvoiceRow invoice={item} />
);

/**
 * GET /invoices?studentId=: the student's booking invoices (payment proofs), newest first, in one
 * inset card inside the gutter (one container rule).
 */
export function StudentInvoicesList({ studentId }: { studentId: string }) {
  const list = useStudentInvoices(studentId, true);
  return (
    <LazyList
      data={list.data ?? []}
      keyExtractor={keyOf}
      renderItem={renderInvoice}
      tabBar={false}
      endSpace={24}
      refreshing={list.isRefetching}
      onRefresh={() => void list.refetch()}
      ListEmptyComponent={
        <ListEmptySlot
          loaded={list.data !== undefined}
          failed={list.isError}
          empty={<EmptyState title={t.mobileStudentFile.money.invoicesEmpty} />}
          error={
            <ErrorState
              onRetry={() => void list.refetch()}
              message={t.mobileStudentFile.money.error}
            />
          }
        />
      }
    />
  );
}
