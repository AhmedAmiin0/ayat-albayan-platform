import type { Duration } from '@ab/catalog';
import { t } from '@ab/web-kit';

const words: Record<string, string> = t.enums.duration;

export const durationText = (minutes: Duration): string =>
  words[String(minutes)] ?? String(minutes);
