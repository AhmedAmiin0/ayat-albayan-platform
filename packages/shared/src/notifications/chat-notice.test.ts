import { describe, expect, it } from 'vitest';
import { chatNoticeData, OPEN_CHAT } from './chat-notice';
import { webNotificationPath } from './web-path';

const ID = '11111111-1111-4111-8111-111111111111';
const PHONE = '+966500000000';
const notice: Record<string, string> = { kind: 'payment_due', ...chatNoticeData(ID, PHONE) };

describe('a notice that opens the family chat', () => {
  it('its data names the student, the chat and the phone', () => {
    expect(OPEN_CHAT).toBe('chat');
    expect(chatNoticeData(ID, PHONE)).toEqual({ studentId: ID, open: 'chat', phone: PHONE });
  });

  it('sales and admins land in the chat of that number', () => {
    expect(webNotificationPath(notice, 'sales')).toBe('/sales/inbox?phone=%2B966500000000');
    expect(webNotificationPath(notice, 'admin')).toBe('/admin/inbox?phone=%2B966500000000');
  });

  it('without the field the student opens, as before', () => {
    const { open: _open, ...plain } = notice;
    expect(webNotificationPath(plain, 'admin')).toBe(`/admin/students/${ID}`);
    expect(webNotificationPath(plain, 'sales')).toBe('/sales/students');
  });

  it('a phone that is no number: the student, never a broken chat', () => {
    expect(webNotificationPath({ ...notice, phone: 'x' }, 'admin')).toBe(`/admin/students/${ID}`);
    expect(webNotificationPath({ ...notice, phone: 'x' }, 'sales')).toBe('/sales/students');
  });

  it('a teacher never gets the phone in an address', () => {
    expect(webNotificationPath(notice, 'teacher')).toBe('/teacher/students');
  });
});
