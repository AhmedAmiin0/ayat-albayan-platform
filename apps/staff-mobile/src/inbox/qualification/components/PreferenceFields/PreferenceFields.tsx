import { View } from 'react-native';
import { t, FilterPills, FormLabel } from '@ab/mobile-kit';
import { DayChips } from '@/inbox/qualification/components/DayChips';
import type { QualFieldsProps } from '@/inbox/qualification/components/QualificationFields';
import { QualText } from '@/inbox/qualification/components/QualText';
import { PrefGroup } from './PrefGroup';
import { usePreferenceFields } from './use-preference-fields';

/** R-LEAD-03: start-time range from 30-minute choices, never typed (rule 6). */
export function PreferenceFields(props: QualFieldsProps) {
  const p = usePreferenceFields(props);
  return (
    <View style={{ gap: 14 }}>
      <PrefGroup label={t.leads.availableDays} error={props.errors.available_days}>
        <DayChips
          value={props.form.available_days}
          onChange={(available_days) => props.onChange({ available_days })}
        />
      </PrefGroup>
      <FormLabel>{t.leads.preferredTime}</FormLabel>
      {p.times.map((time) => (
        <PrefGroup key={time.key} label={time.title} error={props.errors[time.key]}>
          <FilterPills
            role="radiogroup"
            accessibilityLabel={time.label}
            items={time.items}
            value={props.form[time.key]}
            onChange={(v) => props.onChange({ [time.key]: v })}
          />
        </PrefGroup>
      ))}
      <PrefGroup label={p.tzLabel} error={props.errors.tz}>
        <FilterPills
          role="radiogroup"
          accessibilityLabel={t.leads.tz}
          items={p.tzItems}
          value={props.form.tz}
          onChange={(tz) => props.onChange({ tz })}
        />
      </PrefGroup>
      <PrefGroup label={t.leads.groupKind} error={props.errors.group_kind}>
        <FilterPills
          role="radiogroup"
          accessibilityLabel={t.leads.groupKind}
          items={p.groupItems}
          value={props.form.group_kind}
          onChange={(group_kind) => props.onChange({ group_kind })}
        />
      </PrefGroup>
      <QualText {...props} field="notes" label={t.leads.notes} multiline />
    </View>
  );
}
