import type { HourRange } from '@ab/schedule';
import type { Ref } from 'react';

export interface HourAxisProps {
  hours: HourRange;
  ref?: Ref<HTMLDivElement>;
}
