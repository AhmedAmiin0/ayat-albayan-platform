import ar from '@ab/shared/i18n/ar.json' with { type: 'json' };
import { emptyContent, type ReportPageReport } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { pageByline, pageLines } from './page-lines';

const words = {
  text: { v2: ar.reports.v2, grade: ar.enums.grade, program: ar.enums.program, lang: 'ar' as const },
  v1: ar.reports,
};
const grades: ReportPageReport['grades'] = {
  recitation: null, memorization: null, revision: null, tajweed: null, engagement: null,
  commitment: null,
};
const report = (over: Partial<ReportPageReport> = {}): ReportPageReport => ({
  form_version: 2, attendance: 'on_time', program: 'quran', recited: null,
  new_memorization: null, revision: null, theory: null, grades, grade_overall: 'excellent',
  notes: 'أداء ممتاز', homework: 'مراجعة الملك', next_plan: null, content: emptyContent(),
  version: 1, submitted_at: '2026-10-04T15:00:00Z', edited_at: null, ...over,
});

describe('pageByline', () => {
  const byWords = { lessonOf: ar.reports.v2.lessonOf, teacher: ar.reportPage.teacher };
  const at = { starts_at: '2026-10-04T14:00:00Z', ends_at: '2026-10-04T14:45:00Z' };
  const teacher = { name: 'أبرار' };

  it("the lesson's place in its package, then the teacher", () => {
    const lesson = { ...at, slot: { position: 10, total: 12 } };
    expect(pageByline({ lesson, teacher }, byWords)).toBe('الحلقة 10 من 12 · المعلم/ة: أبرار');
  });

  it.each([undefined, null])('no number (%s): the teacher only', (slot) => {
    expect(pageByline({ lesson: { ...at, slot }, teacher }, byWords)).toBe('المعلم/ة: أبرار');
  });
});

describe('pageLines', () => {
  it("a new-form report: the new form's lines only", () => {
    const keys = pageLines(report(), words).map((l) => l.key);
    expect(keys.slice(0, 2)).toEqual(['attendance', 'program']);
    expect(keys).not.toContain('recited');
  });

  it('an original-form report: its four text answers after the attendance and the program', () => {
    const answers = { recited: 'الملك 1–15', new_memorization: 'ن', revision: 'م', theory: 'ن' };
    const lines = pageLines(report({ form_version: 1, ...answers, content: null }), words);
    expect(lines.slice(0, 6).map((l) => l.key)).toEqual([
      'attendance', 'program', 'recited', 'newMemorization', 'revision', 'theory',
    ]);
    expect(lines[2]?.value).toBe('الملك 1–15');
  });

  it('leaves out every blank answer, whatever the form version', () => {
    const v1 = pageLines(report({ form_version: 1, recited: 'الملك', content: null }), words);
    expect(v1.map((l) => l.key)).toEqual(['attendance', 'program', 'recited', 'overall', 'homework', 'note']);
    const bare = report({ grade_overall: null, homework: null, notes: null });
    expect(pageLines(bare, words).map((l) => l.key)).toEqual(['attendance', 'program']);
    expect(pageLines(bare, words).every((l) => l.value !== null && l.value !== '')).toBe(true);
  });
});
