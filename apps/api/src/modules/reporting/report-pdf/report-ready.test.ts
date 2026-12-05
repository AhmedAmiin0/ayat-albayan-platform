import { describe, expect, it } from 'vitest';
import { reportDate, reportReadyDedupKey, reportReadyMessage, type ReportReadyInput } from './report-ready';

const guardian = { id: 'g1', phone_e164: '+966551234567', tz: 'Asia/Riyadh' };
const NOW = new Date('2026-09-29T15:12:00Z');
const FEEDBACK = 'https://api.example/r/Ab12Cd34Ef';
const input = (over: Partial<ReportReadyInput> = {}): ReportReadyInput => ({
  reportId: 'r1',
  lessonId: 'l1',
  studentName: 'سلمى',
  studentCode: 'AB-0183',
  startsAt: new Date('2026-09-29T14:00:00Z'),
  guardian,
  pdfPath: 's1/l1.pdf',
  teacherName: 'أ. هدى',
  feedbackUrl: FEEDBACK,
  numbering: { packageN: null, packages: [], lessonNo: 3 },
  ...over,
});

describe('report_ready message (R-REP-03, docs/19 «Report flow»)', () => {
  it('file name: lesson-{N}-{student}, the date in the guardian zone without a number', () => {
    const none = { packageN: null, packages: [], lessonNo: null };
    const late = new Date('2026-09-29T22:30:00Z');
    const msg = reportReadyMessage(input({ startsAt: late, numbering: none }), NOW);
    expect(msg.template_params.document.filename).toBe('lesson-2026-09-30-سلمى.pdf');
    const trial = reportReadyMessage(input({ trial: true }), NOW);
    expect(trial.template_params.document.filename).toBe('lesson-trial-سلمى.pdf');
  });

  it('one message per report, whatever the version', () => {
    expect(reportReadyDedupKey('r1')).toBe('report_ready:r1');
  });

  it('session_report_pdf: [student, dd/MM/yyyy, teacher, feedback link] and the PDF document', () => {
    expect(reportReadyMessage(input(), NOW)).toEqual({
      direction: 'outbound',
      status: 'queued',
      phone_e164: '+966551234567',
      guardian_id: 'g1',
      lesson_id: 'l1',
      template_key: 'report_ready',
      template_params: {
        '1': 'سلمى',
        '2': '29/09/2026',
        '3': 'أ. هدى',
        '4': FEEDBACK,
        document: { bucket: 'reports', path: 's1/l1.pdf', filename: 'lesson-3-سلمى.pdf' },
        crm: { report: 'regular' },
      },
      dedup_key: 'report_ready:r1',
      scheduled_for: '2026-09-29T15:12:00.000Z',
    });
  });

  it('formats {{2}} in the guardian zone, not the student or the teacher', () => {
    const late = new Date('2026-09-29T22:30:00Z');
    expect(reportReadyMessage(input({ startsAt: late }), NOW).template_params['2']).toBe('30/09/2026');
    const london = { ...guardian, tz: 'Europe/London' };
    expect(reportReadyMessage(input({ startsAt: late, guardian: london }), NOW).template_params['2']).toBe('29/09/2026');
    expect(reportDate(new Date('2026-10-26T09:00:00Z'), 'Asia/Riyadh')).toBe('26/10/2026');
  });

  it('a trial lesson goes with the same template and values', () => {
    const msg = reportReadyMessage(input({ trial: true }), NOW);
    expect(msg.template_key).toBe('report_ready');
    expect(msg.template_params['4']).toBe(FEEDBACK);
  });
});
