import { Button, FormAlert, t } from '@ab/web-kit';
import { currentMonth } from '@/features/finance/payouts/api';
import { MonthSelect } from '@/features/finance/payouts/shared/MonthSelect';
import type { MonthActionsProps } from './MonthActions.types';
import { useMonthActions } from './use-month-actions';

/** The month picker, the two CSV exports and generate: shown only on the month tab. */
export function MonthActions(props: MonthActionsProps) {
  const v = useMonthActions({ month: props.month });
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-2.5">
        <MonthSelect
          label={t.payouts.month}
          value={props.month}
          latest={currentMonth()}
          onChange={props.onMonth}
        />
        <div className="ms-auto flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="secondary"
            disabled={!props.hasRows || v.csv.isPending}
            onClick={() => v.csv.mutate()}
          >
            {t.payouts.exportCsv}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={v.ledger.isPending}
            onClick={() => v.ledger.mutate()}
          >
            {t.finance.ledgerCsv}
          </Button>
          <Button type="button" disabled={props.generating} onClick={props.onGenerate}>
            {props.hasRows ? t.payouts.regenerate : t.payouts.generate}
          </Button>
        </div>
      </div>
      {v.failed && <FormAlert>{t.common.error}</FormAlert>}
    </>
  );
}
