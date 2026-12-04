import { kid } from '@/sales-subscribe/testing/fixtures';
import {
  childOf,
  isRenewing,
} from '@/sales-subscribe/screens/SalesSubscribeScreen/subscribe-screen.helpers';

const student = (id: string, renewDue: boolean) => kid({ id, renew_due: renewDue });
const one = [student('a', true)];
const two = [student('a', true), student('b', false)];

test('childOf: the pick wins, then the route, then the only child', () => {
  expect(childOf(two, { picked: 'b', route: 'a' })).toBe('b');
  expect(childOf(two, { picked: undefined, route: 'a' })).toBe('a');
  expect(childOf(one, { picked: undefined, route: undefined })).toBe('a');
});

test('childOf: none yet with siblings and no pick, or an id that is not hers', () => {
  expect(childOf(two, { picked: undefined, route: undefined })).toBe('');
  expect(childOf(two, { picked: 'x', route: undefined })).toBe('');
  expect(childOf([], { picked: undefined, route: undefined })).toBe('');
});

test('isRenewing: only a renew link, and only while the picked child is due', () => {
  expect(isRenewing(true, student('a', true))).toBe(true);
  expect(isRenewing(true, student('b', false))).toBe(false);
  expect(isRenewing(true, undefined)).toBe(true);
  expect(isRenewing(false, student('a', true))).toBe(false);
});
