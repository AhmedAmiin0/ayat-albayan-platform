import { describe, expect, it } from 'vitest';
import {
  toTeacherRows,
  UNREAD_COUNT_ROLES,
} from '@/modules/teaching/student-channels/channel.mapper';

const AT = '2026-12-16T10:00:00.000Z';
const summary = { student_id: '1', unread: 0, last_at: AT };

describe('a card in the teacher chat list', () => {
  it('the preview is the card plain body, sent by the system', () => {
    const [row] = toTeacherRows(
      [{ id: '1', name: 'سارة', code: 'AB-0001' }],
      [{ ...summary, last_body: 'طلب تغيير موعد الحلقة', last_role: 'system' }],
    );
    expect(row?.last_message).toEqual({
      ...{ body: 'طلب تغيير موعد الحلقة', sender_role: 'system' },
      ...{ created_at: AT, deleted: false },
    });
  });

  it('a card is not a person message: it never adds to the unread count', () => {
    expect(UNREAD_COUNT_ROLES).not.toContain('system');
  });

  it('a phone in the student name or the preview never reaches the teacher', () => {
    const [row] = toTeacherRows(
      [{ id: '1', name: 'سارة +201001234567', code: 'AB-0001' }],
      [{ ...summary, last_body: 'كلمني على 0100 123 4567', last_role: 'guardian' }],
    );
    expect(JSON.stringify(row)).not.toMatch(/\d{4} ?\d{3} ?\d{4}/);
    expect(row?.student_name).toBe('سارة •••');
  });
});
