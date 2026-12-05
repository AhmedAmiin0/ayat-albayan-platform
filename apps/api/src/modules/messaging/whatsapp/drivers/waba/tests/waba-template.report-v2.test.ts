import { describe, expect, it } from 'vitest';
import { REPORT_READY, templateRow } from '@/modules/messaging/whatsapp/whatsapp.fakes';
import { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';
import { wabaTemplate } from '@/modules/messaging/whatsapp/drivers/waba/waba-template';

// report_ready_v2 (migration 20261204000100): the PDF header and two URL buttons in one send.

const REPORT_V2 = templateRow({
  ...REPORT_READY,
  key: 'report_ready_v2',
  meta_name: 'report_ready_v2',
  body_ar: 'تقرير {{1}} بتاريخ {{2}} مع {{3}}. الرابط: {{4}} شكرًا',
  params: ['student_name', 'lesson_date', 'teacher_name', 'report_link'],
  buttons: [
    { type: 'url', text: 'رأيكم يهمنا', url: 'https://app.ayatalbayan.com/feedback/{{1}}' },
    { type: 'url', text: 'عرض التقرير', url: 'https://app.ayatalbayan.com/report/{{1}}' },
  ],
});
const doc = { bucket: 'reports', path: 's1/l1.pdf', filename: 'r.pdf' };
const params = {
  '1': 'سلمى',
  '2': '29/09/2026',
  '3': 'هدى',
  '4': 'https://app.example/report/abc',
  document: doc,
  buttons: ['tok.sig', 'abc'],
};
const send = { to: '+966500000004', template: REPORT_V2, params, documentUrl: 'https://s/r.pdf' };

describe('wabaTemplate: report_ready_v2', () => {
  it('the document header, four body values, the feedback token then the public id', () => {
    expect(wabaTemplate(send)).toEqual({
      name: 'report_ready_v2',
      language: 'ar',
      body: ['سلمى', '29/09/2026', 'هدى', 'https://app.example/report/abc'],
      header: { link: 'https://s/r.pdf', filename: 'r.pdf' },
      buttons: [
        { index: 0, kind: 'url', value: 'tok.sig' },
        { index: 1, kind: 'url', value: 'abc' },
      ],
    });
  });

  it('a missing button value is refused, never sent as an empty link', () => {
    const one = { ...send, params: { ...params, buttons: ['tok.sig'] } };
    expect(() => wabaTemplate(one)).toThrow(WaError);
  });
});
