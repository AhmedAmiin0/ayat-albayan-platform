import type { Tone } from '@ab/money';
import type { IconName } from '@ab/web-kit';
import type { StatePillProps } from './StatePill.types';

interface Look {
  tone: Tone;
  icon: IconName;
}

export const STATE_LOOK: Readonly<Record<StatePillProps['state'], Look>> = {
  valid: { tone: 'ok', icon: 'check' },
  ending: { tone: 'act', icon: 'clock' },
  ended: { tone: 'bad', icon: 'clock' },
  upcoming: { tone: 'neutral', icon: 'clock' },
  waiting: { tone: 'act', icon: 'eye' },
};
