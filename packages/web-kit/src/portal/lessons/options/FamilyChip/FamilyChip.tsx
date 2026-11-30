import { StatusMark } from '@ab/web-kit/components/ui/surface/status-mark';
import type { FamilyChipProps } from './FamilyChip.types';
import { useFamilyChip } from './use-family-chip';

/** Shown on every portal lesson card and the family week. */
export function FamilyChip({ lesson }: FamilyChipProps) {
  const { mark } = useFamilyChip({ lesson });
  return <StatusMark tone={mark.tone} label={mark.label} />;
}
