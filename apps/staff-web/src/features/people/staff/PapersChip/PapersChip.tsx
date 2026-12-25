import { Icon, Pill } from '@ab/web-kit';
import { CHIP_LOOK, chipText } from './papers-chip.helpers';
import type { PapersChipProps } from './PapersChip.types';

/** All the papers of a person in one line, the worst first. */
export function PapersChip({ chip }: PapersChipProps) {
  const { tone, icon } = CHIP_LOOK[chip.state];
  return (
    <Pill tone={tone}>
      <Icon name={icon} className="size-3.5" />
      {chipText(chip)}
    </Pill>
  );
}
