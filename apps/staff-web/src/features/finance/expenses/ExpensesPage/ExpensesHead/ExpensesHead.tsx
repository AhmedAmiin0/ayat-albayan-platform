import { Button, Cartouche, Icon, PageHead, t } from '@ab/web-kit';
import { currentMonth, MonthSelect } from '@/features/finance/payouts';
import type { ExpensesHeadProps } from './ExpensesHead.types';

export function ExpensesHead({ month, onMonth, year, ...on }: ExpensesHeadProps) {
  const yearLabel = t.finance.yearView.replace('{year}', month.slice(0, 4));
  return (
    <PageHead>
      <Cartouche>{t.expenses.title}</Cartouche>
      <MonthSelect
        label={t.expenses.month}
        value={month}
        latest={currentMonth()}
        onChange={onMonth}
      />
      <Button type="button" variant="ghost" aria-pressed={year} onClick={on.onToggleYear}>
        {year ? t.finance.monthView : yearLabel}
      </Button>
      <div className="ms-auto flex flex-wrap gap-2.5">
        <Button type="button" variant="secondary" disabled={on.csvPending} onClick={on.onCsv}>
          {t.payouts.exportCsv}
        </Button>
        <Button onClick={on.onAdd}>
          <Icon name="plus" />
          {t.expenses.add}
        </Button>
      </div>
    </PageHead>
  );
}
