import { View } from 'react-native';
import { t, Button, FilterPills, Section, ErrorLine } from '@ab/mobile-kit';
import {
  ALL,
  ENTITIES,
  isFiltered,
  NO_FILTERS,
  ROLES,
  dateError,
  type ActivityFilters,
} from '@/ops/activity/activity-filters';
import { entityLabel, roleLabel } from '@/ops/activity/activity-format';
import type { ActivityFilterBarProps } from './ActivityFilterBar.types';
import { DateRange } from './DateRange';

const pills = (values: readonly string[], label: (v: string) => string) => [
  { value: ALL, label: t.mobileAdmin.activity.all },
  ...values.map((v) => ({ value: v, label: label(v) })),
];

/** Who (role), what (item) and when (from / to day): the API's filters, applied as typed. */
export function ActivityFilterBar({ value, onChange }: ActivityFilterBarProps) {
  const a = t.mobileAdmin.activity;
  const err = dateError(value);
  const set = (patch: Partial<ActivityFilters>) => onChange({ ...value, ...patch });
  return (
    <View style={{ gap: 12 }}>
      <Section title={a.role}>
        <FilterPills
          items={pills(ROLES, roleLabel)}
          value={value.role}
          onChange={(role) => set({ role })}
          accessibilityLabel={a.role}
        />
      </Section>
      <Section title={a.entity}>
        <FilterPills
          items={pills(ENTITIES, entityLabel)}
          value={value.entity}
          onChange={(entity) => set({ entity })}
          accessibilityLabel={a.entity}
        />
      </Section>
      <DateRange from={value.from} to={value.to} onChange={set} />
      {err ? <ErrorLine message={a[err]} /> : null}
      {isFiltered(value) || value.from || value.to ? (
        <Button variant="secondary" label={a.clear} onPress={() => onChange(NO_FILTERS)} />
      ) : null}
    </View>
  );
}
