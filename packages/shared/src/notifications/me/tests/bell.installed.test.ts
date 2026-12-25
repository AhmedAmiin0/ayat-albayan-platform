import { describe, expect, it } from 'vitest';
import { notificationsPageSchema } from '..';

const row = {
  id: '3f1c2a5e-8b7d-4c1e-9a2b-1d2e3f4a5b6c',
  kind: 'new_student',
  title: 'طالب جديد',
  body: 'يوسف',
  data: { studentId: 's-1' },
  created_at: '2026-12-24T08:00:00.000Z',
  read_at: null,
};
const page = (items: unknown[]) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 20,
  unread: 1,
});

describe('the bell between an api and an app of different age', () => {
  it('one bell row of a later kind does not refuse the page', () => {
    const later = { ...row, kind: 'quiz_ready', title: 'اختبار جديد' };
    const read = notificationsPageSchema.parse(page([later, row]));
    expect(read.items).toEqual([{ ...later, kind: null }, row]);
  });

  it('a row without its title is still refused', () => {
    const { title: _title, ...bare } = row;
    expect(notificationsPageSchema.safeParse(page([bare])).success).toBe(false);
  });
});
