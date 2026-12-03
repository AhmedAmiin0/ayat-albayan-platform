import type { FilterPill } from '@ab/mobile-kit';

export interface PickGroupProps<V extends string> {
  label: string;
  required?: boolean;
  items: readonly FilterPill<V>[];
  value: V;
  onChange: (value: V) => void;
  error?: string | undefined;
}
