import { describe, expect, it } from 'vitest';
import { driveFileLink } from '@ab/catalog';
import type { CellValue } from '@/modules/platform/google-sync/google-client.port';
import { matchDate } from '@/modules/platform/google-sync/writers/sheets/attendance-row';

const OURS = 'ourPdfFile123';
const row = (date: CellValue, pdf: CellValue = null): CellValue[] => {
  const cells: CellValue[] = Array.from({ length: 13 }, () => null);
  cells[0] = date;
  cells[12] = pdf;
  return cells;
};

describe('matchDate', () => {
  it('finds our row by its PDF link, even after a script row of the same day', () => {
    const rows = [row('2026-10-20'), row('2026-10-21'), row('2026-10-21', driveFileLink(OURS))];
    expect(matchDate(rows, { date: '2026-10-21', pdfFileId: OURS })).toEqual({ kind: 'ours', row: 4 });
  });

  it('calls a same-day row without our PDF the script row', () => {
    const rows = [row('2026-10-21', driveFileLink('someoneElse99'))];
    expect(matchDate(rows, { date: '2026-10-21', pdfFileId: OURS })).toEqual({ kind: 'script' });
  });

  it('never claims a row when the lesson has no PDF yet', () => {
    const rows = [row('2026-10-21', driveFileLink(OURS))];
    expect(matchDate(rows, { date: '2026-10-21', pdfFileId: null })).toEqual({ kind: 'script' });
  });

  it('answers none when no row holds the date, and skips short rows', () => {
    expect(matchDate([row('2026-10-20'), []], { date: '2026-10-21', pdfFileId: OURS }))
      .toEqual({ kind: 'none' });
  });
});
