import { Button, Cartouche, PageHead, t } from '@ab/web-kit';
import { currentMonth } from '@/features/finance/payouts/api';
import { MonthSelect } from '@/features/finance/payouts/shared/MonthSelect';
import type { PayoutsHeadProps } from './PayoutsHead.types';

export function PayoutsHead({ month, onMonth, hasRows, csv, ledger, generate }: PayoutsHeadProps) {
  return (
    <PageHead>
      <Cartouche>{t.payouts.title}</Cartouche>
      <MonthSelect
        label={t.payouts.month}
        value={month}
        latest={currentMonth()}
        onChange={onMonth}
      />
      <div className="ms-auto flex flex-wrap gap-2.5">
        <Button
          type="button"
          variant="secondary"
          disabled={!hasRows || csv.pending}
          onClick={csv.run}
        >
          {t.payouts.exportCsv}
        </Button>
        <Button type="button" variant="secondary" disabled={ledger.pending} onClick={ledger.run}>
          {t.finance.ledgerCsv}
        </Button>
        <Button type="button" disabled={generate.pending} onClick={generate.run}>
          {hasRows ? t.payouts.regenerate : t.payouts.generate}
        </Button>
      </div>
    </PageHead>
  );
}
