import { describe, expect, it } from 'vitest';
import { toReportSource } from '@/modules/platform/google-sync/sync/google-sync.mapper';

const rep = {
  id: 'r1',
  student_id: 's1',
  status: 'submitted',
  pdf_path: 'p/r1.pdf',
  pdf_status: 'ready',
  version: 3,
  attendance: null,
  program: null,
  recited: null,
  new_memorization: null,
  revision: null,
  grade_overall: null,
  notes: null,
  homework: null,
};

const parts = {
  rep,
  lesson: { starts_at: '2026-01-01T10:00:00Z', meeting_link: 'm' },
  student: { name: 'S', program: null },
  teacher: { display_name_ar: 'T' },
  seq: { seq: 7 },
  imported: [],
};

describe('toReportSource', () => {
  it('maps a found report with its parts', () => {
    expect(toReportSource(parts)).toEqual({
      reportId: 'r1',
      studentId: 's1',
      studentName: 'S',
      studentProgram: null,
      teacherName: 'T',
      startsAt: '2026-01-01T10:00:00Z',
      meetingLink: 'm',
      seq: 7,
      report: rep,
      pdfPath: 'p/r1.pdf',
      pdfReady: true,
      version: 3,
      exportable: true,
    });
  });

  it('falls back when the teacher or sequence row is missing', () => {
    const out = toReportSource({ ...parts, teacher: null, seq: null });
    expect([out.teacherName, out.seq]).toEqual(['', null]);
  });

  it('is not ready while the pdf is pending', () => {
    expect(toReportSource({ ...parts, rep: { ...rep, pdf_status: null } }).pdfReady).toBe(false);
  });
});
