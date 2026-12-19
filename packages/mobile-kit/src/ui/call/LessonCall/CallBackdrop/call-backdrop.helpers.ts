import type { SparkleSpot } from './Sparkle';

/** Six sparkles scattered round the arch, each starting its twinkle at its own moment (ms). */
export const SPARKLES: readonly SparkleSpot[] = [
  { id: 'a', top: '9%', start: '12%', lead: 0 },
  { id: 'b', top: '15%', start: '84%', lead: 500 },
  { id: 'c', top: '33%', start: '6%', lead: 900 },
  { id: 'd', top: '41%', start: '89%', lead: 250 },
  { id: 'e', top: '61%', start: '13%', lead: 1150 },
  { id: 'f', top: '57%', start: '83%', lead: 650 },
];
