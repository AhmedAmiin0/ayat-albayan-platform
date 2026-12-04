import ar from '@ab/shared/i18n/ar.json' with { type: 'json' };
import en from '@ab/shared/i18n/en.json' with { type: 'json' };
import { emptyContent, type ReportContent } from '@ab/shared';
import { reportView } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { reportV2Lines, type ReportV2Text } from '../../../..';

const AR: ReportV2Text = { v2: ar.reports.v2, grade: ar.enums.grade, program: ar.enums.program, lang: 'ar' };
const EN: ReportV2Text = { v2: en.reports.v2, grade: en.enums.grade, program: en.enums.program, lang: 'en' };
const content = (over: Partial<ReportContent>): ReportContent => ({ ...emptyContent(), ...over });
const report = content({
  segments: [{ kind: 'new', surah: 67, from: 1, to: 15, grade: null }],
  juzParts: [
    { kind: 'revision', juz: 30, grade: 'excellent' },
    { kind: 'revision', juz: 29, grade: null },
  ],
});
const lines = (text: ReportV2Text) =>
  reportV2Lines(
    reportView({ form_version: 2, attendance: 'on_time', content: report }),
    text,
  ).filter((l) => l.key.startsWith('segment.') || l.key.startsWith('juz.'));

describe('reportV2Lines: whole-juz parts', () => {
  it('follow the surah parts, each with its track, number, name and grade', () => {
    expect(lines(AR)).toEqual([
      { key: 'segment.0', label: 'الحفظ الجديد', value: 'سورة الملك · الآيات 1–15' },
      { key: 'juz.0', label: 'المراجعة', value: `الجزء 30 (عم) · ${ar.enums.grade.excellent}` },
      { key: 'juz.1', label: 'المراجعة', value: 'الجزء 29 (تبارك)' },
    ]);
  });

  it('in the app’s language', () => {
    expect(lines(EN)[1]).toEqual({
      key: 'juz.0',
      label: 'Revision',
      value: `Juz 30 (عم) · ${en.enums.grade.excellent}`,
    });
  });
});
