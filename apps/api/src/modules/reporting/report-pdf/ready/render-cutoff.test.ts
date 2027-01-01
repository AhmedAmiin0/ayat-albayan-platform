import { describe, expect, it } from 'vitest';
import {
  CLOCK_SLACK_MS,
  lookAgain,
  renderCutoff,
  renderFrom,
  SEND_GRACE_MS,
} from './render-cutoff';

const NOW = new Date('2026-11-11T10:00:00Z');
const at = (iso: string) => new Date(iso).getTime();

describe('renderCutoff (docs/46 D5, B3)', () => {
  it('30 minutes: submits up to now − 30 min − 60 s grace are due', () => {
    expect(renderCutoff(NOW, 30).toISOString()).toBe('2026-11-11T09:29:00.000Z');
  });

  it('the window boundary is not yet due: the grace keeps an in-flight edit out of the render', () => {
    const closedAt = at('2026-11-11T09:30:00Z');
    expect(closedAt).toBeGreaterThan(renderCutoff(NOW, 30).getTime());
    const later = new Date(NOW.getTime() + SEND_GRACE_MS);
    expect(closedAt).toBeLessThanOrEqual(renderCutoff(later, 30).getTime());
  });

  it('0 minutes: everything submitted so far is due at once (clock slack, no grace)', () => {
    expect(renderCutoff(NOW, 0).getTime()).toBe(NOW.getTime() + CLOCK_SLACK_MS);
  });

  it('the longest window (1440 min) still sends a day later', () => {
    expect(renderCutoff(NOW, 1440).toISOString()).toBe('2026-11-10T09:59:00.000Z');
  });
});

describe('renderFrom: the same rule for one report', () => {
  it.each([0, 1, 30, 1440])(
    '%i minutes: due exactly when renderCutoff lets it through',
    (minutes) => {
      const submitted = new Date('2026-11-11T09:00:00Z');
      const from = renderFrom(submitted, minutes);
      expect(renderCutoff(from, minutes)).toEqual(submitted);
      const before = new Date(from.getTime() - 1);
      expect(renderCutoff(before, minutes).getTime()).toBeLessThan(submitted.getTime());
    },
  );
});

describe('lookAgain: when a waiting report is looked at next', () => {
  const inMs = (ms: number) => new Date(NOW.getTime() + ms);
  it.each([
    ['at the end of the window, when that is near', 20_000, 20_000],
    ['after a minute at most, so a changed window counts for it', 600_000, 60_000],
    ['never at once, so two clocks that differ do not spin', 10, 5_000],
  ])('%s', (_name, end, next) => {
    expect(lookAgain(inMs(end), NOW)).toEqual(inMs(next));
  });
});
