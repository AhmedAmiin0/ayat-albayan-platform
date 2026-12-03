import { View } from 'react-native';
import { t, FilterPills, FormLabel } from '@ab/mobile-kit';
import { DayChips } from '@/inbox/qualification/components/DayChips';
import type { QualFieldsProps } from '@/inbox/qualification/components/QualificationFields';
import { QualText } from '@/inbox/qualification/components/QualText';
import { PrefGroup } from './PrefGroup';
import { usePreferenceFields } from './use-preference-fields';

/** R-LEAD-03: start-time range from 30-minute choices, never typed (rule 6). */
export function PreferenceFields(props: QualFieldsProps) {
  const { form, errors, onChange } = props;
  const p = usePreferenceFields(props);
  const time = (key: 'preferred_from' | 'preferred_to', label: string) => (
    <PrefGroup label={p.timeLabel(key, label)} error={errors[key]}>
      <FilterPills
        role="radiogroup"
        accessibilityLabel={label}
        items={p.timeItems(key)}
        value={form[key]}
        onChange={(v) => onChange({ [key]: v })}
      />
    </PrefGroup>
  );
  return (
    <View style={{ gap: 14 }}>
      <PrefGroup label={t.leads.availableDays} error={errors.available_days}>
        <DayChips
          value={form.available_days}
          onChange={(available_days) => onChange({ available_days })}
        />
      </PrefGroup>
      <FormLabel>{t.leads.preferredTime}</FormLabel>
      {time('preferred_from', t.availability.from)}
      {time('preferred_to', t.availability.to)}
      <PrefGroup label={p.tzLabel} error={errors.tz}>
        <FilterPills
          role="radiogroup"
          accessibilityLabel={t.leads.tz}
          items={p.tzItems}
          value={form.tz}
          onChange={(tz) => onChange({ tz })}
        />
      </PrefGroup>
      <PrefGroup label={t.leads.groupKind} error={errors.group_kind}>
        <FilterPills
          role="radiogroup"
          accessibilityLabel={t.leads.groupKind}
          items={p.groupItems}
          value={form.group_kind}
          onChange={(group_kind) => onChange({ group_kind })}
        />
      </PrefGroup>
      <QualText {...props} field="notes" label={t.leads.notes} multiline />
    </View>
  );
}
