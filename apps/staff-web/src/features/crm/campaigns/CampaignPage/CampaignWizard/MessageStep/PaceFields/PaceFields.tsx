import { Field, Input, t } from '@ab/web-kit';
import type { PaceFieldsProps } from './PaceFields.types';

/** At most 20 a minute and 250 a day (rule 7); the room of the number may allow fewer. */
export function PaceFields({ perMinute, dayCap, onPace }: PaceFieldsProps) {
  const M = t.crm.campaigns.message;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={M.perMinute}>
        {(c) => (
          <Input
            {...c}
            type="number"
            min={1}
            max={20}
            value={perMinute}
            onChange={(e) => onPace('per_minute', e.target.value)}
          />
        )}
      </Field>
      <Field label={M.dayCap}>
        {(c) => (
          <Input
            {...c}
            type="number"
            min={1}
            max={250}
            value={dayCap}
            onChange={(e) => onPace('day_cap', e.target.value)}
          />
        )}
      </Field>
    </div>
  );
}
