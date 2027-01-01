import type { StudentLabel } from '@ab/shared';
import { Button, Field, Select, t } from '@ab/web-kit';
import {
  packageName,
  StudentPicker,
  type SubscriptionView,
} from '@/features/finance/subscriptions';
import { paidOfText } from './payment-texts';
import { useSubscriptionPicker } from './use-subscription-picker';

interface SubscriptionPickerProps {
  student: StudentLabel | null;
  onStudent: (student: StudentLabel | null) => void;
  picked: SubscriptionView | null;
  onPick: (sub: SubscriptionView | null) => void;
  /** A payment is on its way: its answer is told to the package it was sent for. */
  locked?: boolean;
}

const optionText = (s: SubscriptionView) =>
  `${packageName(s)} · ${t.enums.subscriptionStatus[s.status]} · ${paidOfText(s)}`;

/**
 * Any package of any student, not only the first 100 unpaid ones: search the student (name, phone
 * or code), then choose among their packages that have not ended (unpaid, active, paused; a
 * stopped one still owes, an unused-cancelled one never: countsForMoney).
 */
export function SubscriptionPicker(props: SubscriptionPickerProps) {
  const { student, onStudent, picked, onPick, locked = false } = props;
  const packages = useSubscriptionPicker(props);
  const { open, current, problem, readAgain, changeStudent, none } = packages;

  if (!student) return <StudentPicker onPick={onStudent} />;
  return (
    <div className="grid gap-2">
      <p className="flex items-center gap-2 text-sm">
        <span className="font-semibold text-ink">{student.name}</span>
        <Button type="button" variant="ghost" size="sm" disabled={locked} onClick={changeStudent}>
          {t.finance.changeStudent}
        </Button>
      </p>
      <Field
        label={t.payments.mobile.chooseSubscription}
        hint={none ? t.finance.noOpenPackages : undefined}
        error={problem ?? undefined}
      >
        {(p) => (
          <Select
            {...p}
            value={picked?.id ?? ''}
            disabled={locked || !current}
            onChange={(e) => onPick(open.find((s) => s.id === e.target.value) ?? null)}
          >
            <option value="" disabled>
              {t.payments.mobile.chooseSubscription}
            </option>
            {open.map((s) => (
              <option key={s.id} value={s.id}>
                {optionText(s)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {problem && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="justify-self-start"
          onClick={readAgain}
        >
          {t.common.retry}
        </Button>
      )}
    </div>
  );
}
