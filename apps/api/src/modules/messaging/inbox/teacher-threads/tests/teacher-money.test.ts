import { describe, expect, it } from 'vitest';
import { threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { toThreadView } from '@/modules/messaging/inbox/threads/threads.mapper';
import {
  visibleToTeacher,
  withoutPayment,
} from '@/modules/messaging/inbox/teacher-threads/teacher-money';

const LINK = 'academy_package_renewal_link_v1';
const pay = (length: number) =>
  `https://api.example.test/pay/${'kT_-9'.repeat(20).slice(0, length)}`;
const row = (body: string | null, template_key: string | null = null) => ({ body, template_key });

describe('visibleToTeacher: no price and no payment address reaches a teacher (R-TCH-03)', () => {
  it('hides the renewal template, whatever its text', () => {
    expect(visibleToTeacher(row(null, LINK))).toBe(false);
    expect(visibleToTeacher(row('انتهت باقة ريم', LINK))).toBe(false);
  });

  it.each([32, 43, 64])('hides a text with a payment address of %i characters', (length) => {
    expect(visibleToTeacher(row(`رابط دفع باقة ريم: 120 ر.س\n${pay(length)}`))).toBe(false);
  });

  it('hides the renewal template as the script relay writes it: its name, then its values', () => {
    expect(visibleToTeacher(row(`[${LINK}]\nريم\n8 حلقات\n120 ر.س`))).toBe(false);
  });

  it('shows every other message, a page that only looks like a payment address too', () => {
    const shown = [
      row(null),
      row('السلام عليكم'),
      row(null, 'lesson_reminder'),
      row('انتهت حلقات باقة ريم', 'package_finished'),
      row('https://example.test/pay/short'),
      row(`https://example.test/play/${'k'.repeat(40)}`),
      row(`سألت عن [${LINK}]`),
    ];
    expect(shown.map(visibleToTeacher)).toEqual(shown.map(() => true));
  });
});

describe('withoutPayment: the last line of a chat in a teacher’s list', () => {
  const NOW = new Date('2026-10-02T09:00:00Z');
  const line = (body: string | null, key: string | null = null) =>
    withoutPayment(toThreadView(threadRow({ last_body: body, last_template_key: key }), NOW));

  it('a text with a payment address has no text', () => {
    expect(line(`120 ر.س ${pay(43)}`)).toMatchObject({ last_body: null, last_template_key: null });
  });

  it('the renewal template keeps its name and loses its text', () => {
    expect(line('120 ر.س', LINK)).toMatchObject({ last_body: null, last_template_key: LINK });
  });

  it('any other line is the same line', () => {
    const view = toThreadView(threadRow({ last_body: 'السلام عليكم' }), NOW);
    expect(withoutPayment(view)).toEqual(view);
  });
});
