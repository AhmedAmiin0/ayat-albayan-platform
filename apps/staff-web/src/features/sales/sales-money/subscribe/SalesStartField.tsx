import { daysBefore, SALES_START_BACK_DAYS } from '@ab/shared';
import { Field, Input, t } from '@ab/web-kit';
import { NoCommissionNote, UsedBeforeField } from '@/features/finance/subscriptions';
import { dateLabel } from '@/features/teaching/schedule';

/** `usedBefore` is lessons already used, only when started before (0 otherwise). */
export type StartValue = { startsOn: string; alreadyStarted: boolean; usedBefore: number };

type Props = {
  /** Holds subscriptions.set_start_date. */
  canSet: boolean;
  /** Today in Riyadh (YYYY-MM-DD): the default day. */
  today: string;
  value: StartValue;
  /** usedBeforeMax(lessons of the chosen package); a renewal shows a note instead (max 0). */
  used: { max: number; renewal: boolean };
  onChange: (patch: Partial<StartValue>) => void;
  error?: string | null;
};

const startHint = (day: string, min: string): string =>
  `${dateLabel(day)} · ${t.datePicker.earliest.replace('{date}', dateLabel(min))}`;

/** Without subscriptions.set_start_date only today (docs/16 row 24); back-dating up to a year. */
export function SalesStartField({ canSet, today, value, used, onChange, error }: Props) {
  if (!canSet) return <p className="text-sm text-ink-2">{t.salesMoney.startsOnDefault.replace('{date}', dateLabel(today))}</p>;
  const min = value.alreadyStarted ? daysBefore(today, SALES_START_BACK_DAYS) : today;
  return (
    <div className="grid gap-3">
      <Field
        label={t.salesMoney.startsOn}
        hint={startHint(value.startsOn, min)}
        error={error ?? undefined}
      >
        {(p) => (
          <Input
            {...p}
            type="date"
            dir="ltr"
            className="max-w-[220px]"
            min={min}
            value={value.startsOn}
            onChange={(e) => onChange({ startsOn: e.target.value })}
            required
          />
        )}
      </Field>
      <NoCommissionNote startsOn={value.startsOn} usedBefore={value.usedBefore} />
      <label className="flex min-h-11 items-start gap-2.5">
        <input
          type="checkbox"
          className="mt-1 size-4 accent-[var(--lapis)]"
          checked={value.alreadyStarted}
          onChange={(e) => onChange({ alreadyStarted: e.target.checked, ...(e.target.checked ? {} : { usedBefore: 0 }) })}
        />
        <span className="grid gap-0.5">
          <span className="text-sm font-semibold text-ink">{t.salesMoney.alreadyStarted}</span>
          <span className="text-xs text-ink-3">{t.salesMoney.alreadyStartedHint}</span>
        </span>
      </label>
      {value.alreadyStarted &&
        (used.renewal ? (
          <p className="text-xs text-ink-3">{t.salesMoney.usedBeforeRenewal}</p>
        ) : (
          <UsedBeforeField value={value.usedBefore} max={used.max} onChange={(usedBefore) => onChange({ usedBefore })} />
        ))}
    </div>
  );
}
