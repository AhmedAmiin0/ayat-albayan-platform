import type { UserRole } from '@ab/catalog';
import { describe, expect, it, vi } from 'vitest';
import { fakePushDb, pushService } from '@/common/push/push.fakes';
import { CourseDue } from '@/modules/finance/subscriptions/course-due/course-due';
import {
  CourseDueRepo,
  type UnbookedPackage,
} from '@/modules/finance/subscriptions/course-due/course-due.repo';

// The seller of a package is stored and outlives a change of role: the notice holds the family's
// number, so it is for who is sales or admin today.
const SOLD: UnbookedPackage = {
  subscriptionId: 'sub1',
  studentId: 'st1',
  student: 'سهيلة',
  phone: '+966500000000',
  soldBy: 'seller',
  package: '8',
  lessonsTotal: 8,
};
const DRAFT = { savedBy: 'seller', savedAt: '2026-11-06T10:00:00.000Z' };

const toldAs = async (role: UserRole, send: (due: CourseDue) => Promise<unknown>) => {
  const { db, writes } = fakePushDb([
    { id: 'boss', role: 'admin', push_tokens: [] },
    { id: 'seller', role, push_tokens: [] },
  ]);
  const repo = new CourseDueRepo(db);
  vi.spyOn(repo, 'overdue').mockResolvedValue([SOLD]);
  vi.spyOn(repo, 'package').mockResolvedValue(SOLD);
  await send(new CourseDue(repo, pushService(db)));
  return writes.map((w) => Reflect.get(Object(w.value), 'profile_id'));
};

describe.each([
  ['days not booked two hours after the payment', (due: CourseDue) => due.sweep(new Date())],
  ['days that could not be booked at the payment', (due: CourseDue) => due.clash('sub1', DRAFT)],
])('CourseDue, %s', (_name, send) => {
  it('a seller who is sales today is told, after the admins', async () => {
    expect(await toldAs('sales', send)).toEqual(['boss', 'seller']);
  });

  it.each(['assistant', 'teacher'] as const)('one who is %s today is not', async (role) => {
    expect(await toldAs(role, send)).toEqual(['boss']);
  });
});
