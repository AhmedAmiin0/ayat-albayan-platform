import { Icon, Pill } from '@ab/web-kit';
import { STATE_LOOK } from './state-pill.helpers';
import type { StatePillProps } from './StatePill.types';

/** Where a contract or a paper stands, in words as well as in colour. */
export function StatePill({ state, text }: StatePillProps) {
  const { tone, icon } = STATE_LOOK[state];
  return (
    <Pill tone={tone}>
      <Icon name={icon} className="size-3.5" />
      {text}
    </Pill>
  );
}
