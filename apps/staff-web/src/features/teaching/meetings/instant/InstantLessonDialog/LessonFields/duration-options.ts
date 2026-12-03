import { DURATIONS } from '@ab/catalog';
import { t } from '@ab/web-kit';

const durations: Record<string, string> = t.enums.duration;

export const DURATION_OPTIONS = DURATIONS.map((d) => ({
  value: d,
  label: durations[String(d)] ?? d,
}));
