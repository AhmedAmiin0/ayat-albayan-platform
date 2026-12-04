import type { GOOGLE_GROUP } from '@/ops/values/lib/google-values';
import type { GroupId } from '@/ops/values/lib/value-groups';

export type Chip = GroupId | typeof GOOGLE_GROUP;

export interface ChipItem {
  value: Chip;
  label: string;
  count: number;
}
