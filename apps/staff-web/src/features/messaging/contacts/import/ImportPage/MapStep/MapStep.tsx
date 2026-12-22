import { Button, Field, FormAlert, RadioChips, Select, t } from '@ab/web-kit';
import { MapTable } from './MapTable';
import type { MapStepProps } from './MapStep.types';
import { COUNTRY_OPTIONS, RULE_OPTIONS } from './map-step.helpers';
import { useMapStep } from './use-map-step';

/** A local number is read in the chosen country; the server holds back any it cannot read. */
export function MapStep(props: MapStepProps) {
  const v = useMapStep(props);
  return (
    <section aria-labelledby={v.headingId} className="grid gap-4">
      <p id={v.headingId} className="text-sm text-ink-2">
        {v.intro}
      </p>
      <MapTable rows={v.rows} targets={v.targets} />
      {v.twoPhones && (
        <p role="status" className="text-sm font-semibold text-ink">
          {t.crm.contacts.common.twoPhoneColumns}
        </p>
      )}
      <RadioChips
        name="import-rule"
        legend={t.crm.contacts.web.import.ruleLegend}
        options={RULE_OPTIONS}
        value={props.choices.rule}
        onChange={v.setRule}
      />
      <Field label={t.crm.contacts.web.import.country}>
        {(p) => (
          <Select
            {...p}
            value={props.choices.country}
            onChange={(e) => v.setCountry(e.target.value)}
            className="w-auto max-w-full"
          >
            {COUNTRY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {props.error && <FormAlert>{props.error}</FormAlert>}
      <div className="flex gap-2">
        <Button variant="ghost" onClick={props.onBack}>
          {t.crm.contacts.web.import.back}
        </Button>
        <Button disabled={props.busy} onClick={props.onNext}>
          {t.crm.contacts.web.import.toReview}
        </Button>
      </div>
    </section>
  );
}
