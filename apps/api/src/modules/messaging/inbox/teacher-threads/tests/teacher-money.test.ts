import { describe, expect, it } from 'vitest';
import { threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { toThreadView } from '@/modules/messaging/inbox/threads/threads.mapper';
import { withoutPayment } from '@/modules/messaging/inbox/teacher-threads/teacher-money';

const LINK = 'academy_package_renewal_link_v1';
const ADDRESS = `https://api.example.test/pay/${'k'.repeat(43)}`;

describe('withoutPayment: the last line of a chat in a teacher’s list', () => {
  const NOW = new Date('2026-10-02T09:00:00Z');
  const line = (body: string | null, key: string | null = null) =>
    withoutPayment(toThreadView(threadRow({ last_body: body, last_template_key: key }), NOW));

  it('a text with a payment address has no text', () => {
    expect(line(`120 ر.س ${ADDRESS}`)).toMatchObject({ last_body: null, last_template_key: null });
  });

  it('the renewal template keeps its name and loses its text', () => {
    expect(line('120 ر.س', LINK)).toMatchObject({ last_body: null, last_template_key: LINK });
  });

  it('any other line is the same line', () => {
    const view = toThreadView(threadRow({ last_body: 'السلام عليكم' }), NOW);
    expect(withoutPayment(view)).toEqual(view);
  });
});
