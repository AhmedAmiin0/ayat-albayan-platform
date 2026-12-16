import { routeFor, teacherRouteFor } from './notification-route';
import { salesRouteFor } from './notification-route.roles';
import { pushStudentId, pushThreadKey, pushThreadRef } from './push-data';

// Review finding 8: a push's studentId is untrusted JSON that ends up in a route path, checked by
// one zod schema ({ studentId: z.uuid() }) in every route that opens a student.

const ID = '5a000000-0000-4000-8000-000000000001';

test('a uuid studentId is read', () => {
  expect(pushStudentId({ kind: 'channel_message', studentId: ID })).toBe(ID);
});

test.each([
  ['a path', { studentId: '../more' }],
  ['a query', { studentId: `${ID}?open=x` }],
  ['not a uuid', { studentId: 's-1' }],
  ['empty', { studentId: '' }],
  ['a number', { studentId: 12 }],
  ['missing', { kind: 'payment_due' }],
  ['no object', 'studentId'],
  ['null', null],
])('%s → null', (_name, data) => {
  expect(pushStudentId(data)).toBeNull();
});

test('a studentId that is not a uuid opens the list in every route that opens a student', () => {
  const bad = { studentId: 's-1' };
  expect(salesRouteFor({ kind: 'channel_message', ...bad })).toBe('/sales/students');
  expect(salesRouteFor({ kind: 'payment_due', open: 'course', ...bad })).toBe('/sales/students');
  expect(routeFor({ kind: 'report_submitted', ...bad })).toBe('/students');
  expect(teacherRouteFor({ kind: 'channel_message', ...bad })).toBe('/teacher/messages');
});

const REF = `t_${'a'.repeat(43)}`;

test('a teacher chat push: its thread_ref is read, and is the key of the chat it refreshes', () => {
  expect(pushThreadRef({ kind: 'new_message', thread_ref: REF })).toBe(REF);
  expect(pushThreadKey({ kind: 'new_message', thread_ref: REF })).toBe(REF);
  expect(pushThreadKey({ kind: 'new_message', phone: '+966552147730' })).toBe('+966552147730');
});

test.each([
  ['a phone', { thread_ref: '+966552147730' }],
  ['a path', { thread_ref: `t_${'a'.repeat(40)}/..` }],
  ['too short', { thread_ref: 't_abc' }],
  ['a number', { thread_ref: 12 }],
  ['missing', { kind: 'new_message' }],
  ['null', null],
])('thread_ref %s → null', (_name, data) => {
  expect(pushThreadRef(data)).toBeNull();
});
