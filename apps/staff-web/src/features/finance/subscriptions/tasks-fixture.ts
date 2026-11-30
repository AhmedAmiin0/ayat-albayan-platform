import { studentListItemFixture } from '@ab/shared/testing';
import { WEEKLY } from './money-fixture';

export const TASK = {
  id: 'k1',
  kind: 'renewal_due',
  subject_type: 'subscription',
  subject_id: 'sub-1',
  student: WEEKLY.student,
  title: 'بقيت حلقتان',
  due_at: null,
  done_at: null,
  created_at: '2026-10-02T09:00:00Z',
};
const page = <T>(items: T[]) => ({ items, total: items.length, page: 1, pageSize: 20 });

export function route(path: string) {
  if (path.startsWith('/admin-tasks')) return page([TASK]);
  if (path.startsWith('/students?'))
    return page([
      studentListItemFixture({ ...WEEKLY.student, guardian_name: 'أم سهيلة', status: 'active' }),
    ]);
  return page([WEEKLY]);
}
