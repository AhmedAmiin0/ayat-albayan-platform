import { Field, Select, t } from '@ab/web-kit';
import { monthLabel, monthOptions } from '@/features/finance/payouts';
import type { CommissionMonthProps } from './CommissionMonth.types';

/** Every month, then my last 24 newest first, counted from the server's month, not the clock. */
export function CommissionMonth({ value, latest, onChange }: CommissionMonthProps) {
  const L = t.assistants.ledger;
  const months = latest ? monthOptions(latest, { count: 24, value: value || latest }) : [];
  return (
    <Field label={L.month}>
      {(p) => (
        <Select {...p} className="w-auto" value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{L.allMonths}</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
