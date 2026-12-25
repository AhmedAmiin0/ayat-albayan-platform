import { describe, expect, it } from 'vitest';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { maskForTeacher, NAME_MASK } from '@/modules/messaging/inbox/teacher-threads/refs';

const keys = new ThreadRefs('test-thread-ref-secret-0123456789abcdef').keys([]);
const same = (row: object) => expect(maskForTeacher(row, keys)).toEqual(row);

describe('maskForTeacher: a number among words (R-TCH-03, R-MSG-05)', () => {
  it.each(['snippet', 'title', 'description', 'header', 'headline', 'address', 'text', '9'])(
    'the text under «%s» loses the number typed in it',
    (key) => {
      const row = { [key]: 'خالتها 0501234567 مساءً' };
      expect(maskForTeacher(row, keys)).toEqual({ [key]: `خالتها ${NAME_MASK} مساءً` });
    },
  );

  it('a name or a file name loses the number among its words', () => {
    const row = {
      display_name: 'أم ياسمين 0501234567',
      name: 'ياسمين 0501234567',
      interactive_payload: { document: { filename: 'سجل 0501234567.pdf' } },
    };
    expect(maskForTeacher(row, keys)).toEqual({
      display_name: `أم ياسمين ${NAME_MASK}`,
      name: `ياسمين ${NAME_MASK}`,
      interactive_payload: { document: { filename: `سجل ${NAME_MASK}.pdf` } },
    });
  });

  it('a contact card keeps no number, however it is written', () => {
    const card = {
      name: { formatted_name: '+966 50 123 4567' },
      phones: [{ phone: '+966 50 123 4567', wa_id: '966501234567', type: 'CELL' }],
    };
    expect(maskForTeacher({ contacts: [card] }, keys)).toEqual({
      contacts: [
        {
          name: { formatted_name: NAME_MASK },
          phones: [{ phone: NAME_MASK, wa_id: NAME_MASK, type: 'CELL' }],
        },
      ],
    });
  });
});

describe('maskForTeacher: what holds digits and is no phone stays byte for byte', () => {
  it('prices, days, times and verses in a text', () => {
    same({ body: 'الباقة 290 أو 1200.50 ريال، يوم 16/12/2026 الساعة 17:00، من 2:255 إلى 2:286' });
    same({ caption: 'من 2026-12-16 - 2026-12-20', 1: '2026-12-16 17:00', 2: '100 - 200 - 300' });
  });

  it('ids, also one made of digits only', () => {
    same({
      id: 'a0000000-0000-4000-8000-000000000001',
      guardian_id: '10000000-0000-4000-8000-000000000001',
      lesson_id: '12345678-1234-4123-8123-123456789012',
      code: 'AB-0101',
    });
  });

  it('instants with microseconds, days and cursors', () => {
    const at = '2026-10-01T09:30:00.123456+00:00';
    const id = '10000000-0000-4000-8000-000000000001';
    same({ created_at: at, sent_at: '2026-10-01 09:30:00.123456+00', renews_on: '2026-10-01' });
    same({
      cursor: `${at}~${id}`,
      next_cursor: `${at}_${id}`,
      scope: 'teacher:r2:0123456789012345',
    });
  });

  it('signed links, storage paths, tokens and template buttons', () => {
    same({
      media_url:
        'https://files.test/sign/out/1759392000000.pdf?token=e30.1234567890&expires=1759392000',
      meeting_link: 'https://zoom.us/j/81234567890',
      template_params: {
        button: '1759392000-k3',
        buttons: ['ab-sara-1759392000'],
        payloads: ['confirm:12345678-1234-4123-8123-123456789012'],
        document: { bucket: 'out', path: 'out/1759392000000/r.pdf', filename: 'تقرير.pdf' },
      },
      template: { buttons: [{ type: 'url', url: 'https://quran.test/r/1759392000000' }] },
    });
  });

  it('the link of a lesson report in a sent template, and an agreed day in a text', () => {
    const report = 'https://app.example.com/report/da45eec8a4b04dce824527706a9177cf';
    same({
      body: `تقرير سارة جاهز: ${report}`,
      template_key: 'report_ready_v2',
      template_params: { 1: 'سارة', 2: 'الأربعاء 16 ديسمبر', 3: 'منى', 4: report },
      template: { buttons: [{ text: 'التقرير', url: report }] },
    });
    same({ body: 'الحصة القادمة الأربعاء 16/12/2026 5 م', filename: 'IMG-20261216-WA0012.jpg' });
  });

  it('a link without a phone stays whole in a text; a phone link loses the number', () => {
    same({ body: 'الصفحة https://quran.test/page/1234567?aya=255 لليوم' });
    same({ text: 'https://zoom.us/j/81234567890' });
    const typed = { body: 'https://wa.me/966501234567' };
    expect(maskForTeacher(typed, keys)).toEqual({ body: `https://wa.me/${NAME_MASK}` });
  });
});
