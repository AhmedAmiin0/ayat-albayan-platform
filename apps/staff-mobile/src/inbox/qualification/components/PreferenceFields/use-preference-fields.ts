import { GROUP_KINDS, type GroupKind } from '@ab/shared';
import { tzChoices } from '@ab/time';
import { t, type FilterPill, cityOf } from '@ab/mobile-kit';
import { timeOptions } from '@/inbox/qualification/lib/qualification-form';
import type { QualFieldsProps } from '@/inbox/qualification/components/QualificationFields';
import { hhmm, useClockCycle } from '@/core/lib/clock';
import { CLEAR } from './clear';

type TimeKey = 'preferred_from' | 'preferred_to';

const TIMES = (): readonly { key: TimeKey; label: string }[] => [
  { key: 'preferred_from', label: t.availability.from },
  { key: 'preferred_to', label: t.availability.to },
];

const GROUP_PILLS = (): FilterPill<GroupKind | ''>[] => [
  CLEAR,
  ...GROUP_KINDS.map((v) => ({ value: v, label: t.leads.groupKindOption[v] })),
];

export function usePreferenceFields({ form }: QualFieldsProps) {
  const cycle = useClockCycle();
  return {
    // A long row scrolls: the label carries the pick, so it shows even when its pill is off screen.
    times: TIMES().map(({ key, label }) => ({
      key,
      label,
      title: form[key] ? `${label} ${hhmm(form[key], cycle)}` : label,
      items: [CLEAR, ...timeOptions(form[key]).map((v) => ({ value: v, label: hhmm(v, cycle) }))],
    })),
    tzLabel: form.tz ? `${t.leads.tz} · ${cityOf(form.tz)}` : t.leads.tz,
    tzItems: [CLEAR, ...tzChoices(form.tz).map((id) => ({ value: id, label: cityOf(id) }))],
    groupItems: GROUP_PILLS(),
  };
}
