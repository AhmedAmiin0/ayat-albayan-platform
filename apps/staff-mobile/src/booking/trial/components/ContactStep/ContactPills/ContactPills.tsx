import type { Gender, LeadSource } from '@ab/catalog';
import { t, FilterPills } from '@ab/mobile-kit';
import { GENDER_PILLS, sourcePills, TZ_PILLS } from '@/booking/trial/lib/contact-pills';
import { DurationPills } from '@/booking/trial/components/DurationPills';
import { PillGroup } from '@/booking/trial/components/ContactStep/PillGroup';
import type { ContactPillsProps } from './ContactPills.types';
import { pillHandlers } from './contact-pills.helpers';

/** The zone is picked, never typed. */
export function ContactPills({ value, onChange, withDuration }: ContactPillsProps) {
  const { onGender, onSource } = pillHandlers(onChange);
  return (
    <>
      <PillGroup label={t.students.gender}>
        <FilterPills<Gender | ''>
          role="radiogroup"
          wrap
          accessibilityLabel={t.students.gender}
          items={GENDER_PILLS}
          value={value.studentGender ?? ''}
          onChange={onGender}
        />
      </PillGroup>
      <PillGroup label={t.students.tz}>
        <FilterPills
          role="radiogroup"
          wrap
          accessibilityLabel={t.students.tz}
          items={TZ_PILLS}
          value={value.tz}
          onChange={(tz) => onChange({ tz })}
        />
      </PillGroup>
      {withDuration ? (
        <DurationPills
          value={value.durationMin}
          onChange={(durationMin) => onChange({ durationMin })}
        />
      ) : null}
      <PillGroup label={t.guardians.source}>
        <FilterPills<LeadSource | ''>
          role="radiogroup"
          wrap
          accessibilityLabel={t.guardians.source}
          items={sourcePills(value.source)}
          value={value.source ?? ''}
          onChange={onSource}
        />
      </PillGroup>
    </>
  );
}
