import type { Shown } from './LessonCountdown.types';

export const TONE: Record<Shown, string> = {
  now: 'bg-ok-soft text-ok',
  opensIn: 'bg-sunk text-ink-2',
  startsIn: 'bg-act-soft text-act',
};
