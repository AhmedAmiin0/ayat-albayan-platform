import { describe, expect, it } from 'vitest';
import {
  isAutomatic,
  isRenewalMessage,
  RENEWAL_KEYS,
} from '@/modules/messaging/whatsapp/sender/automatic';

const PACKAGE = '5b000000-0000-4000-8000-000000000001';
const ADMIN = 'a0000000-0000-4000-8000-000000000001';

describe('isRenewalMessage: the messages the package renewal writes by itself', () => {
  it('their keys name the finished package', () => {
    expect(RENEWAL_KEYS).toEqual({
      link: 'renewal_link:',
      finished: 'package_finished:',
      reply: 'renewal_reply:',
    });
  });

  it.each(Object.values(RENEWAL_KEYS))('%s: ours without an author, not ours with one', (key) => {
    const dedup_key = `${key}${PACKAGE}`;
    expect(isRenewalMessage({ dedup_key, created_by: null })).toBe(true);
    expect(isRenewalMessage({ dedup_key, created_by: ADMIN })).toBe(false);
  });

  it.each([`renewal_due:${PACKAGE}`, `lesson_reminder:${PACKAGE}`, 'admin:5f0c', null])(
    '%s is another message',
    (dedup_key) => {
      expect(isRenewalMessage({ dedup_key, created_by: null })).toBe(false);
    },
  );

  it('the reply is a plain text, and automatic like the two templates', () => {
    const reply = { template_key: null, dedup_key: `${RENEWAL_KEYS.reply}${PACKAGE}` };
    expect(isAutomatic({ ...reply, created_by: null })).toBe(true);
    expect(isAutomatic({ ...reply, created_by: ADMIN })).toBe(false);
  });
});
