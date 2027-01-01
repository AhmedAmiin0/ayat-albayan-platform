import { describe, expect, it } from 'vitest';
import { lessonRow } from '@/modules/teaching/lessons/lessons.fakes';
import { toLessonView } from '@/modules/teaching/lessons/lessons.mapper';

const student = { id: 's1', code: 'AB-0001', name: 'سهيلة', tz: 'Asia/Riyadh' };
const row = (counted: boolean) =>
  lessonRow({
    lesson_students: [
      { ...{ student_id: 's1', attendance: null, chargeable: counted, counted }, student },
    ],
  });
const free = (role: 'admin' | 'sales' | 'teacher' | 'guardian', counted = false) =>
  toLessonView(row(counted), { role, seq: new Map() }).students[0]?.free;

describe('toLessonView: a place that is not on the package (R-SCH-13)', () => {
  it('the office sees the mark, on a free place alone', () => {
    expect([free('admin'), free('sales')]).toEqual([true, true]);
    expect(free('admin', true)).toBeUndefined();
  });

  it('a teacher and a family never read it: it is money', () => {
    expect([free('teacher'), free('guardian')]).toEqual([undefined, undefined]);
  });

  it('nor can a teacher tell it from what the lesson would use', () => {
    const uses = (role: 'admin' | 'teacher', counted: boolean) =>
      toLessonView(row(counted), { role, seq: new Map() }).students[0]?.chargeable;
    expect([uses('teacher', false), uses('teacher', true)]).toEqual([true, true]);
    expect([uses('admin', false), uses('admin', true)]).toEqual([false, true]);
  });
});
