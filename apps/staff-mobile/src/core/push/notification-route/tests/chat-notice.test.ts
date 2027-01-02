import type { Permission } from '@ab/catalog';
import { chatNoticeData } from '@ab/shared';
import { routeIn } from '@/core/push/notification-route/notification-route';

// docs/30 §6: a renewal that needs a person opens the family's chat, where the work is.
const PHONE = '+966500000001';
const STUDENT = '5a000000-0000-4000-8000-000000000001';
const notice: Record<string, string> = { kind: 'payment_due', ...chatNoticeData(STUDENT, PHONE) };
const only =
  (...held: Permission[]) =>
  (p: Permission) =>
    held.includes(p);

test('the office lands in the chat of that number', () => {
  expect(routeIn('sales', notice)).toBe('/sales/inbox/thread/%2B966500000001');
  expect(routeIn('admin', notice)).toBe('/inbox/thread/%2B966500000001');
});

test('a notice without the field opens the student, as in an app that does not know it', () => {
  const { open: _open, ...plain } = notice;
  expect(routeIn('sales', plain)).toBe('/sales/students');
  expect(routeIn('admin', plain)).toBe(`/students/${STUDENT}`);
});

test('a phone that is no number, or no right to the inbox: never a broken chat', () => {
  expect(routeIn('sales', { ...notice, phone: 'x' })).toBe('/sales/students');
  expect(routeIn('admin', { ...notice, phone: 'x' })).toBe(`/students/${STUDENT}`);
  expect(routeIn('sales', notice, only('self.sales_academy'))).toBe('/sales/students');
});

test('a teacher never gets the number in an address', () => {
  expect(routeIn('teacher', notice)).toBe('/teacher/today');
});
