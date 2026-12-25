import type { TeacherEarningView } from '@ab/money';
import { useMutation } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import {
  Cartouche,
  FormAlert,
  PageHead,
  Toast,
  ListSkeleton,
  t,
  teacherLabel,
} from '@ab/web-kit';
import { CsvButton, downloadCsv } from '@/features/reporting/exports';
import { currentMonth } from '@/features/finance/payouts/api';
import type { Scope } from '@/features/finance/teacher-earnings/api';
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
  const scope: Scope = { kind: 'admin', teacherId };
  const { canWrite, data, isError } = useTeacherEarningsPage(scope);
  const [selected, setSelected] = useState<Map<string, TeacherEarningView>>(new Map());
  const [paying, setPaying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const ledger = useMutation({ mutationFn: () => downloadCsv({ kind: 'teacher-ledger', params: { month: currentMonth(), teacherId } }) });

  if (!data) return isError ? <FormAlert>{t.common.notFound}</FormAlert> : <ListSkeleton />;
  const canPay = data.outstanding > 0;

  return (
    <>
      {isError && <FormAlert>{t.common.notFound}</FormAlert>}
      <div hidden={isError}>
        <PageHead className="mb-3.5">
          <Cartouche>{`${t.earnings.title} · ${teacherLabel(data.teacher)}`}</Cartouche>
          <div className="ms-auto flex flex-wrap gap-2.5">
            <Link to="/admin/teachers/$teacherId" params={{ teacherId }} className="self-center text-sm text-lapis underline underline-offset-4">
              {t.earnings.back}
            </Link>
            <CsvButton
              label={t.finance.ledgerCsv}
              disabled={ledger.isPending}
              onClick={() => ledger.mutate()}
            />
            {canWrite && (
              <PayButton chosen={selected.size} disabled={!canPay} onPay={() => setPaying(true)} />
            )}
          </div>
        </PageHead>
        <EarningsCards balance={data} />
        <SessionsPanel scope={scope} {...(canWrite ? { selected, onSelected: setSelected } : {})} />
        <PaymentsHistory scope={scope} />
      </div>
      {paying && (
        <PayDialog
          teacher={{ id: teacherId, name: teacherLabel(data.teacher) }}
          selected={selected}
          outstanding={data.outstanding}
          onClose={() => setPaying(false)}
          onSaved={(replayed) => {
            setPaying(false);
            setSelected(new Map());
            setToast(replayed ? t.earnings.replayed : t.earnings.saved);
          }}
        />
      )}
      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </>
  );
}
