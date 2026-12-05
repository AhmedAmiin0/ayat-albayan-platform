import { describe, expect, it } from 'vitest';
import { sampleSource } from '@/modules/reporting/report-pdf/report-pdf.fakes';
import { readyMessages } from './report-ready-choice';

// Invented data (report-pdf.fakes): no real student, teacher or phone.
const NOW = new Date('2026-09-29T15:12:00Z');
const PUBLIC_ID = '0123456789abcdef0123456789abcdef';
const base = {
  source: sampleSource({
    report: { ...sampleSource().report, version: 1, submitted_at: '2026-09-29T14:41:00Z' },
  }),
  feedbackUrl: 'https://api.example/r/Ab12Cd34Ef',
  feedbackToken: 'tok.sig',
  origin: 'https://app.example',
  now: NOW,
  pdfPath: 's1/l1.pdf',
  minutes: 30,
};
const v2 = new Set(['report_ready_v2']);

describe('readyMessages: report_ready_v2 (the PDF, the page link and two buttons)', () => {
  it('approved: the PDF, the report page in the text, buttons [feedback token, public id]', () => {
    const [family, ...rest] = readyMessages({ ...base, approved: v2 });
    expect(rest).toEqual([]);
    expect(family).toEqual({
      direction: 'outbound',
      status: 'queued',
      phone_e164: '+966551234567',
      guardian_id: 'g1',
      lesson_id: 'l1',
      template_key: 'report_ready_v2',
      template_params: {
        '1': 'سلمى عبد الرحمن',
        '2': '29/09/2026',
        '3': 'هدى سامي',
        '4': `https://app.example/report/${PUBLIC_ID}`,
        document: {
          bucket: 'reports',
          path: 's1/l1.pdf',
          filename: expect.stringMatching(/^AB-\d{4}_2026-09-29_.+\.pdf$/) as string,
        },
        buttons: ['tok.sig', PUBLIC_ID],
      },
      dedup_key: 'report_ready:r1',
      scheduled_for: NOW.toISOString(),
    });
  });

  it('wins over the link-only template; the teacher’s link still follows', () => {
    const all = new Set(['report_ready_v2', 'report_ready_family', 'report_ready_teacher']);
    const keys = readyMessages({ ...base, approved: all }).map((m) => m.template_key);
    expect(keys).toEqual(['report_ready_v2', 'report_ready_teacher']);
  });

  it('no feedback token (the link failed): the family gets the next way, never an empty button', () => {
    const none = { ...base, feedbackToken: null };
    expect(readyMessages({ ...none, approved: v2 })[0]?.template_key).toBe('report_ready');
    const family = new Set(['report_ready_v2', 'report_ready_family']);
    expect(readyMessages({ ...none, approved: family })[0]?.template_key).toBe(
      'report_ready_family',
    );
  });
});
