import type { Duration } from '@ab/catalog';

export interface DurationFieldProps {
  value: Duration;
  onChange: (value: Duration) => void;
}
