import { describe, expect, it } from 'vitest';
import { sheetDate } from '@/modules/platform/google-sync/writers/sheets/sheet-dates';

describe('sheet dates at the edges', () => {
  it('reads a serial day only strictly inside its window', () => {
    expect(sheetDate(30_000)).toBeNull();
    expect(sheetDate(80_000)).toBeNull();
    expect(sheetDate(46316.75)).toBe('2026-10-21');
  });

  it('never reads a boolean cell', () => {
    expect(sheetDate(true)).toBeNull();
  });

  it('keeps a text date inside 2000-2100, months 1-12 and days 1-31', () => {
    expect(sheetDate('1999-10-21')).toBeNull();
    expect(sheetDate('2101-01-01')).toBeNull();
    expect(sheetDate('2026-00-10')).toBeNull();
    expect(sheetDate('2026-10-32')).toBeNull();
    expect(sheetDate('0/10/2026')).toBeNull();
    expect(sheetDate(' 2.3.2100 ')).toBe('2100-03-02');
  });
});
