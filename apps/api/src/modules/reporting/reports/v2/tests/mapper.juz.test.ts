import { emptyContent } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { v2SubmitColumns } from '@/modules/reporting/reports/v2/report-v2.mapper';

describe('report-v2.mapper: whole-juz parts', () => {
  it('the sheet text of a track names its juz after its surah ranges', () => {
    const content = {
      ...emptyContent(),
      segments: [{ kind: 'revision' as const, surah: 1, from: 1, to: 7, grade: null }],
      juzParts: [{ kind: 'revision' as const, juz: 30, grade: 'good' as const }],
    };
    const form = {
      expectedVersion: 0,
      attendance: 'on_time' as const,
      program: 'quran' as const,
      content,
    };
    const { columns, content: kept } = v2SubmitColumns(form);
    expect(columns).toMatchObject({
      revision: 'الفاتحة 1–7، الجزء 30 (عم)',
      grade_revision: 'good',
    });
    expect(kept.juzParts).toEqual(content.juzParts);
  });
});
