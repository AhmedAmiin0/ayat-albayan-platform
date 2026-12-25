import type { PickOption } from '@/features/crm/automations/api';

export interface PickSelectProps {
  label: string;
  value: string;
  options: readonly PickOption[];
  onPick: (value: string) => void;
  /** A choice that cannot be taken yet stays listed, marked and disabled. */
  disabled?: readonly string[];
}
