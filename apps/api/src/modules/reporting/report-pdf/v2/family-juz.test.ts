import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { STUB_ASSETS } from '@/modules/reporting/report-pdf/report-pdf.fakes';
import { content, familyModel } from './family.fakes';
import { loadFamilyExtras } from './family-source';
import { familyHtml } from './family-template';

// Whole-juz parts on the family report: a row each, and their ayahs count in the juz progress.

const REPORT = { id: 'r1', student_id: 's1', content: {}, submitted_at: '2026-10-27T14:00:00Z' };
const AT = { startsAt: '2026-10-27T13:00:00Z', now: new Date('2026-10-27T14:00:00Z'), seriesId: null };

describe('the family report with whole-juz parts', () => {
  it('each juz is a row of its track, with its number, name and grade', () => {
    const juzParts = [
      { kind: 'revision' as const, juz: 30, grade: 'excellent' as const },
      { kind: 'revision' as const, juz: 29 },
    ];
    const page = familyHtml(familyModel({ content: content({ juzParts }) }), STUB_ASSETS);
    expect(page).toContain(
      '<span class="k">المراجعة</span><span class="v">الجزء 30 (عم)</span></div><span class="pill">ممتاز</span>',
    );
    expect(page).toContain(
      '<span class="k">المراجعة</span><span class="v">الجزء 29 (تبارك)</span></div></div>',
    );
  });

  it('the history holds the earlier reports’ juz as surah ranges, after their surah parts', async () => {
    const earlier = {
      segments: [{ kind: 'new', surah: 67, from: 1, to: 15 }],
      juzParts: [{ kind: 'revision', juz: 2 }],
    };
    const { db } = fakeDb({
      lesson_reports: [{ data: [{ content: earlier }] }],
      lessons: [{ data: null }],
    });
    const out = await loadFamilyExtras(db, REPORT, AT);
    expect(out.history).toEqual([
      { surah: 67, from: 1, to: 15 },
      { surah: 2, from: 142, to: 252 },
    ]);
  });
});
