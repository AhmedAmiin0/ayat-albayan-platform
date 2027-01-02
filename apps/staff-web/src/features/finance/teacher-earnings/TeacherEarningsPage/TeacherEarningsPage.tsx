import { Link } from '@tanstack/react-router';
import {
  Cartouche,
  FormAlert,
  PageHead,
  Toast,
  ListSkeleton,
  t,
  teacherLabel,
} from '@ab/web-kit';
import { CsvButton } from '@/features/reporting/exports';
import { EarningsCards } from '@/features/finance/teacher-earnings/EarningsCards';
import { PayButton } from '@/features/finance/teacher-earnings/PayButton';
import { PayDialog } from '@/features/finance/teacher-earnings/payments/PayDialog';
import { PaymentsHistory } from '@/features/finance/teacher-earnings/payments/PaymentsHistory';
import { SessionsPanel } from '@/features/finance/teacher-earnings/SessionsPanel';
import { useTeacherEarningsPage } from './use-teacher-earnings-page';

/**
 * A balance that cannot be read again hides the page and does not take it away: no button may act
 * on the old one, but a dialog opened from here (drawn on the body) keeps its entry.
 */
export function TeacherEarningsPage({ teacherId }: { teacherId: string }) {
  const { scope, canWrite, canPay, data, problem, ...page } = useTeacherEarningsPage(teacherId);

  if (!data) return problem ? <FormAlert>{problem}</FormAlert> : <ListSkeleton />;

  return (
    <>
      {problem && <FormAlert>{problem}</FormAlert>}
      <div hidden={problem !== null}>
        <PageHead className="mb-3.5">
          <Cartouche>{`${t.earnings.title} · ${teacherLabel(data.teacher)}`}</Cartouche>
          <div className="ms-auto flex flex-wrap gap-2.5">
            <Link to="/admin/teachers/$teacherId" params={{ teacherId }} className="self-center text-sm text-lapis underline underline-offset-4">
              {t.earnings.back}
            </Link>
            <CsvButton
              label={t.finance.ledgerCsv}
              disabled={page.ledger.isPending}
              onClick={() => page.ledger.mutate()}
            />
            {canWrite && (
              <PayButton
                chosen={page.selection.selected.size}
                disabled={!canPay}
                onPay={() => page.setPaying(true)}
              />
            )}
          </div>
        </PageHead>
        <EarningsCards balance={data} />
        <SessionsPanel scope={scope} {...(canWrite ? page.selection : {})} />
        <PaymentsHistory scope={scope} />
      </div>
      {page.paying && (
        <PayDialog
          teacher={{ id: teacherId, name: teacherLabel(data.teacher) }}
          selected={page.selection.selected}
          outstanding={data.outstanding}
          paid={data.paid}
          onClose={() => page.setPaying(false)}
          onSaved={page.onPaid}
        />
      )}
      {page.toast && <Toast message={page.toast} onDismiss={() => page.setToast(null)} />}
    </>
  );
}
