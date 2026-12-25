import { Field, Input, t } from '@ab/web-kit';
import { PickSelect } from '@/features/crm/automations/PickSelect';
import type { WaitFieldsProps } from './WaitFields.types';
import { waitFieldsOf } from './wait-fields.helpers';

/** A wait of 5 minutes to 30 days, or until an hour of the person's day. */
export function WaitFields(props: WaitFieldsProps) {
  const v = waitFieldsOf(props);
  return (
    <>
      <PickSelect
        label={t.crm.automations.steps.wait}
        value={v.mode}
        options={v.modes}
        onPick={v.setMode}
      />
      <Field label={v.label}>
        {(control) => (
          <Input
            {...control}
            type="number"
            inputMode="numeric"
            min={v.min}
            max={v.max}
            value={v.amount}
            onChange={v.setAmount}
          />
        )}
      </Field>
    </>
  );
}
