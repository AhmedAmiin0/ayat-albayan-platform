import { Button, FormAlert, t } from '@ab/web-kit';
import { currentMonth } from '@/features/finance/payouts/api';
import { MonthSelect } from '@/features/finance/payouts/shared/MonthSelect';
import { CsvButton } from '@/features/reporting/exports';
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
          <CsvButton
            label={t.payouts.exportCsv}
            disabled={!props.hasRows || v.csv.isPending}
            onClick={() => v.csv.mutate()}
          />
          <CsvButton
            label={t.finance.ledgerCsv}
            disabled={v.ledger.isPending}
            onClick={() => v.ledger.mutate()}
          />
          {props.canGenerate && (
            <Button type="button" disabled={props.generating} onClick={props.onGenerate}>
              {props.hasRows ? t.payouts.regenerate : t.payouts.generate}
            </Button>
          )}
        </div>
      </div>
      {v.failed && <FormAlert>{t.common.error}</FormAlert>}
    </>
  );
}
