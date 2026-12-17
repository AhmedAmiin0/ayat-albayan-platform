import { Dot } from '@ab/web-kit/components/ui/surface/Dot';
import { Pill } from '@ab/web-kit/components/ui/surface/Pill';
import { LOOK } from './status-mark.helpers';
import type { StatusMarkProps } from './StatusMark.types';

/** A status word in the look its tone asks for (see Pill). */
export function StatusMark({ tone, label, live, className }: StatusMarkProps) {
  if (LOOK[tone] === 'pill')
    return (
      <Pill tone={tone} className={className}>
        {label}
      </Pill>
    );
  return (
    <Dot tone={tone} live={live} className={className}>
      {label}
    </Dot>
  );
}
