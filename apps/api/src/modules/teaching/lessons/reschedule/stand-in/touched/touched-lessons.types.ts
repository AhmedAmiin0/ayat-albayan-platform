import type { UtcWindow } from '@ab/schedule';

export interface TouchedAsk {
  teacherId: string;
  days: UtcWindow;
  now: Date;
}
