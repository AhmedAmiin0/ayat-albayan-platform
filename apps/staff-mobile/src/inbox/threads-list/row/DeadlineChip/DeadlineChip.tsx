import { AppText } from '@ab/mobile-kit';
import type { DeadlineChipProps } from './DeadlineChip.types';
import { useDeadlineChip } from './use-deadline-chip';

/** An unanswered chat whose reply window closes soon: the hours left, in both densities. */
export function DeadlineChip(props: DeadlineChipProps) {
  const chip = useDeadlineChip(props);
  if (chip.hours === null) return null;
  return (
    <AppText numberOfLines={1} style={chip.style}>
      {chip.text}
    </AppText>
  );
}
